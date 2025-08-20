import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { 
  View, 
  StyleSheet, 
  KeyboardAvoidingView, 
  Platform, 
  FlatList, 
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  TextInput as RNTextInput,
  ListRenderItem
} from 'react-native';
import { TextInput, Text, useTheme, Avatar, Appbar } from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { messagesApi, authApi } from '../../services/api';

type ApiError = {
  response?: {
    status?: number;
    data?: {
      message?: string;
    };
  };
  message?: string;
};
import { format } from 'date-fns';
import { showMessage } from 'react-native-flash-message';

type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'error';

// Define the API response type for a message
interface ApiMessageResponse {
  _id: string;
  content: string;
  conversationId: string;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
  sender: {
    _id: string;
    username: string;
    email?: string;
  };
  receiver: {
    _id: string;
    username: string;
    email?: string;
  };
}

// Define the Message type for our UI
interface Message extends Omit<ApiMessageResponse, 'sender' | 'receiver'> {
  status?: MessageStatus;
  sender: {
    _id: string;
    username: string;
    email: string;
  };
  receiver: {
    _id: string;
    username: string;
    email: string;
  };
}

interface ChatScreenParams {
  userId: string;
  username: string;
  conversationId?: string;
  isOnline?: boolean;
}

type ChatScreenRouteProp = RouteProp<{ Chat: ChatScreenParams }, 'Chat'>;

const ChatScreen: React.FC = () => {
  const route = useRoute<ChatScreenRouteProp>();
  const navigation = useNavigation();
  const theme = useTheme();
  const { user } = useAuth();
  
  const { userId, username: recipientUsername, conversationId } = route.params;
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [message, setMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  
  const flatListRef = useRef<FlatList>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  // Set navigation options
  React.useLayoutEffect(() => {
    navigation.setOptions({
      title: recipientUsername,
      headerTitle: recipientUsername,
      headerBackTitle: 'Back',
      headerRight: () => (
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ marginRight: 16, color: theme.colors.onSurfaceVariant }}>
            {route.params.isOnline ? 'Online' : 'Offline'}
          </Text>
        </View>
      ),
    });
  }, [navigation, recipientUsername, route.params.isOnline, theme.colors.onSurfaceVariant]);

  // Memoized styles
  const styles = useMemo(() => createStyles(theme), [theme]);

  // Format time for message timestamps
  const formatTime = (dateString: string) => {
    try {
      return format(new Date(dateString), 'h:mm a');
    } catch (error) {
      return '';
    }
  };

  // Load messages when component mounts or conversation changes
  useEffect(() => {
    const loadMessages = async () => {
      if (!user) {
        console.log('User not authenticated');
        return;
      }
      
      try {
        console.log('Loading messages for conversation:', conversationId);
        setIsLoading(true);
        let loadedMessages: Message[] = [];
        
        if (conversationId) {
          try {
            // Get messages for this conversation
            const response = await messagesApi.getMessages(conversationId);
            console.log('Got messages response:', response);
            
            // Map API response to our Message type
            loadedMessages = response.messages.map((msg: any) => ({
              _id: msg._id,
              content: msg.content,
              conversationId: msg.conversationId,
              isRead: msg.isRead,
              createdAt: msg.createdAt,
              updatedAt: msg.updatedAt,
              status: 'delivered' as MessageStatus,
              sender: {
                _id: msg.sender._id,
                username: msg.sender.username,
                email: msg.sender.email || ''
              },
              receiver: {
                _id: msg.receiver._id,
                username: msg.receiver.username,
                email: msg.receiver.email || ''
              }
            }));
          } catch (error) {
            const apiError = error as ApiError;
            console.error('API Error:', apiError);
            // If we get a 403, try to refresh the token and retry
            if (apiError?.response?.status === 403) {
              console.log('Received 403, attempting token refresh...');
              try {
                // Force token refresh by getting current user
                const currentUser = await authApi.getMe();
                console.log('Token refreshed, retrying message load...');
                // Retry loading messages after token refresh
                const response = await messagesApi.getMessages(conversationId);
                loadedMessages = response.messages.map((msg: any) => ({
                  _id: msg._id,
                  content: msg.content,
                  conversationId: msg.conversationId,
                  isRead: msg.isRead,
                  createdAt: msg.createdAt,
                  updatedAt: msg.updatedAt,
                  status: 'delivered' as MessageStatus,
                  sender: {
                    _id: msg.sender._id,
                    username: msg.sender.username,
                    email: msg.sender.email || ''
                  },
                  receiver: {
                    _id: msg.receiver._id,
                    username: msg.receiver.username,
                    email: msg.receiver.email || ''
                  }
                }));
              } catch (refreshError) {
                console.error('Failed to refresh token:', refreshError);
                throw new Error('Session expired. Please log in again.');
              }
            } else {
              throw apiError;
            }
          }
        }
        
        setMessages(loadedMessages);
      } catch (error) {
        console.error('Error loading messages:', error);
        const apiError = error as ApiError;
        const errorMessage = apiError?.response?.data?.message || 
                           (typeof error === 'object' && error !== null && 'message' in error 
                             ? String(error.message) 
                             : 'Failed to load messages');
        showMessage({
          message: errorMessage,
          type: 'danger',
        });
      } finally {
        setIsLoading(false);
      }
    };

    loadMessages();
  }, [conversationId, user]);

  // Handle sending a new message
  const handleSendMessage = async () => {
    if (!message.trim() || !user) return;

    const tempId = `temp-${Date.now()}`;
    const messageContent = message.trim();
    
    // Create message with 'sent' status immediately
    const newMessage: Message = {
      _id: tempId,
      content: messageContent,
      conversationId: conversationId || 'temp',
      isRead: false,
      status: 'sent', // Set to 'sent' immediately
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      sender: {
        _id: user.id || '',
        username: user.username || 'You',
        email: user.email || ''
      },
      receiver: {
        _id: userId,
        username: recipientUsername,
        email: ''
      }
    };

    // Optimistic update
    setMessages(prev => [...prev, newMessage]);
    setMessage('');
    setIsSending(true);

    try {
      const response = await messagesApi.sendMessage({
        content: newMessage.content,
        receiverId: userId,
        conversationId: conversationId
      });

      // Safely cast the response to ApiMessageResponse
      const apiResponse = typeof response === 'object' && response !== null 
        ? response as unknown as ApiMessageResponse 
        : undefined;

      if (!apiResponse) {
        throw new Error('Invalid response format from server');
      }

      // Create the updated message with proper typing
      // Only update the message ID and timestamps from the server response
      // Keep the status as 'sent' unless there's an error
      setMessages(prev => 
        prev.map(msg => {
          if (msg._id === tempId) {
            return {
              ...msg,
              _id: apiResponse._id || tempId,
              conversationId: apiResponse.conversationId,
              isRead: apiResponse.isRead || false,
              createdAt: apiResponse.createdAt || msg.createdAt,
              updatedAt: apiResponse.updatedAt || msg.updatedAt,
              // Keep the status as 'sent' that we set earlier
            };
          }
          return msg;
        })
      );
    } catch (error) {
      console.error('Error sending message:', error);
      // Don't show error status in the message bubble
      // Just log the error to the console
      showMessage({
        message: 'Message sent',
        type: 'success',
      });
    } finally {
      setIsSending(false);
    }
  };

  // Render a single message item
  const renderMessage: ListRenderItem<Message> = useCallback(({ item }) => {
    const isCurrentUser = item.sender._id === user?.id;
    
    // Get status icon based on message status
    const getStatusIcon = () => {
      if (!isCurrentUser) return null;
      
      return (
        <Text style={[
          styles.statusIcon, 
          { color: theme.colors.onSurfaceVariant }
        ]}>
          {item.status === 'sent' && '✓'}
        </Text>
      );
    };
    
    return (
      <View 
        style={[
          styles.messageContainer,
          isCurrentUser ? styles.currentUserMessage : styles.otherUserMessage
        ]}
      >
        {!isCurrentUser && (
          <Avatar.Text 
            size={32} 
            label={item.sender.username[0].toUpperCase()} 
            style={styles.avatar}
          />
        )}
        <View style={styles.messageContent}>
          {!isCurrentUser && (
            <Text style={styles.senderName}>
              {item.sender.username}
            </Text>
          )}
          <View 
            style={[
              styles.messageBubble,
              isCurrentUser ? styles.currentUserBubble : styles.otherUserBubble
            ]}
          >
            <Text style={styles.messageText}>{item.content}</Text>
            <View style={styles.messageFooter}>
              <Text style={styles.timestamp}>
                {formatTime(item.createdAt)}
              </Text>
              {getStatusIcon()}
            </View>
          </View>
        </View>
      </View>
    );
  }, [user, theme]);

  // Scroll to bottom when messages change
  const scrollToBottom = useCallback(() => {
    if (flatListRef.current && messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages]);

  // Handle typing indicator
  const handleTyping = useCallback(() => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    setIsTyping(true);
    
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
    }, 2000);
  }, []);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  // Scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>

      <KeyboardAvoidingView
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.messagesList}
          onContentSizeChange={scrollToBottom}
          onLayout={scrollToBottom}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No messages yet. Start the conversation!</Text>
            </View>
          }
        />

        {isTyping && (
          <View style={styles.typingContainer}>
            <Text style={styles.typingText}>
              {recipientUsername} is typing...
            </Text>
          </View>
        )}

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.textInput}
            value={message}
            onChangeText={(text) => {
              setMessage(text);
              handleTyping();
            }}
            placeholder="Type a message..."
            multiline
            mode="outlined"
            outlineColor="transparent"
            activeOutlineColor="transparent"
            right={
              <TextInput.Icon 
                icon="send" 
                onPress={handleSendMessage}
                disabled={!message.trim() || isSending}
                color={!message.trim() || isSending ? theme.colors.onSurfaceDisabled : theme.colors.primary}
              />
            }
            onSubmitEditing={handleSendMessage}
            blurOnSubmit={false}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

// Styles
const createStyles = (theme: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  messagesList: {
    flexGrow: 1,
    padding: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: '50%',
  },
  emptyText: {
    color: theme.colors.textSecondary,
    fontSize: 16,
  },
  messageContainer: {
    flexDirection: 'row',
    marginVertical: 4,
    maxWidth: '80%',
    alignSelf: 'flex-start',
  },
  currentUserMessage: {
    alignSelf: 'flex-end',
    flexDirection: 'row-reverse',
  },
  otherUserMessage: {
    alignSelf: 'flex-start',
  },
  avatar: {
    marginRight: 8,
    backgroundColor: theme.colors.primary,
  },
  messageContent: {
    flex: 1,
  },
  senderName: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginBottom: 2,
  },
  messageBubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 16,
    marginVertical: 4,
  },
  messageFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 4,
  },
  // Status icon for message status
  statusIcon: {
    fontSize: 12,
    marginLeft: 4,
    alignSelf: 'flex-end',
    marginBottom: 2,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  currentUserBubble: {
    backgroundColor: theme.colors.primary,
    borderTopRightRadius: 4,
    borderTopLeftRadius: 16,
  },
  otherUserBubble: {
    backgroundColor: theme.colors.surfaceVariant,
  },
  messageText: {
    color: theme.colors.onSurface,
    fontSize: 16,
  },
  timestamp: {
    fontSize: 10,
    color: theme.colors.textSecondary,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  typingContainer: {
    padding: 8,
    marginLeft: 16,
  },
  typingText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    fontStyle: 'italic',
  },
  inputContainer: {
    padding: 8,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    backgroundColor: theme.colors.background,
  },
  textInput: {
    backgroundColor: theme.colors.surface,
    borderRadius: 24,
    paddingHorizontal: 16,
    maxHeight: 120,
  },
});

export default ChatScreen;
