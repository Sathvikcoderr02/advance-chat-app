import React, { useState, useEffect } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, StatusBar, ActivityIndicator } from 'react-native';
import { Text, List, useTheme, Appbar, Divider, Button } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { conversationsApi } from '../../services/api';

import { Conversation } from '../../services/api';

// Create a new interface for the UI that includes all necessary properties
interface ConversationItem {
  id: string;
  name: string;
  lastMessage: string;
  time: string;
  unread: number;
  avatar?: string;
  participants: Array<{
    _id: string;
    username: string;
    email: string;
    isOnline: boolean;
    lastSeen?: string;
  }>;
  unreadCount: number;
  lastMessageContent?: {
    _id: string;
    content: string;
    sender: string;
    read: boolean;
    createdAt: string;
  };
}

type ConversationsScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Chat'>;

const ConversationsScreen = () => {
  // State for conversations
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const theme = useTheme();
  const navigation = useNavigation<ConversationsScreenNavigationProp>();

  // Format conversation data for UI
  const formatConversation = (conversation: Conversation): ConversationItem => {
    const otherParticipant = conversation.participants[0]; // Assuming one-on-one for now
    const lastMessage = conversation.lastMessage;
    
    return {
      id: conversation.id,
      name: otherParticipant?.username || 'Unknown User',
      lastMessage: lastMessage?.content || 'No messages yet',
      time: lastMessage 
        ? new Date(lastMessage.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : 'Just now',
      unread: conversation.unreadCount || 0,
      participants: conversation.participants,
      unreadCount: conversation.unreadCount,
      lastMessageContent: lastMessage,
      avatar: undefined
    };
  };

  // Fetch conversations from API
  useEffect(() => {
    const fetchConversations = async () => {
      try {
        setIsLoading(true);
        setError(null);
        
        const response = await conversationsApi.getConversations();
        
        // Ensure we have conversations to work with
        if (!response || !response.conversations || !Array.isArray(response.conversations)) {
          console.warn('No conversations found in response:', response);
          setConversations([]);
          return;
        }
        
        // Map the API response to our UI model
        const formattedConversations = response.conversations
          .filter((conversation: Conversation) => conversation && conversation.id)
          .map((conversation: Conversation) => {
            // Get the first participant (or use a default if none exist)
            const firstParticipant = conversation.participants?.[0] || {
              _id: '',
              username: 'Unknown User',
              email: '',
              isOnline: false
            };
            
            // Format the conversation for the UI
            return {
              id: conversation.id,
              name: firstParticipant.username,
              lastMessage: conversation.lastMessage?.content || 'No messages yet',
              time: conversation.lastMessage?.createdAt 
                ? new Date(conversation.lastMessage.createdAt).toLocaleTimeString([], { 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  })
                : 'Just now',
              unread: conversation.unreadCount || 0,
              participants: conversation.participants || [firstParticipant],
              unreadCount: conversation.unreadCount || 0,
              lastMessageContent: conversation.lastMessage || {
                _id: 'dummy',
                content: 'Start a new conversation',
                sender: '',
                read: true,
                createdAt: new Date().toISOString()
              },
              avatar: undefined
            };
          });
          
        console.log('Formatted conversations:', formattedConversations);
        setConversations(formattedConversations);
      } catch (err) {
        console.error('Failed to fetch conversations:', err);
        setError('Failed to load conversations. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchConversations();
  }, []);
  const renderItem = ({ item }: { item: ConversationItem }) => (
    <TouchableOpacity
      onPress={() => {
        navigation.navigate('Chat', { 
          conversationId: item.id, 
          userId: item.id,
          username: item.name,
          isOnline: true // Default to true, update with actual data when available
        });
      }}
    >
      <List.Item
        title={item.name}
        description={item.lastMessage}
        left={props => (
          <View style={styles.avatarContainer}>
            <List.Icon
              icon="account-circle"
              color={theme.colors.primary}
              style={styles.avatarIcon}
            />
          </View>
        )}
        right={props => (
          <View style={styles.rightContainer}>
            <Text style={[styles.time, { color: theme.colors.onSurfaceVariant }]}>
              {item.time}
            </Text>
            {item.unread > 0 && (
              <View
                style={[
                  styles.badge,
                  { backgroundColor: theme.colors.primary },
                ]}
              >
                <Text style={styles.badgeText}>
                  {item.unread > 9 ? '9+' : item.unread}
                </Text>
              </View>
            )}
          </View>
        )}
        style={styles.listItem}
      />
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#f5f5f5" />
      <Appbar.Header style={styles.header}>
        <Appbar.Content title="Chats" titleStyle={styles.headerTitle} />
        <Appbar.Action icon="magnify" onPress={() => {}} />
        <Appbar.Action icon="dots-vertical" onPress={() => {}} />
      </Appbar.Header>
      
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : error ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <Button 
            mode="contained" 
            onPress={() => window.location.reload()}
            style={styles.retryButton}
          >
            Retry
          </Button>
        </View>
      ) : (
        <View style={styles.content}>
          <FlatList<ConversationItem>
            data={conversations}
            keyExtractor={item => item.id}
            renderItem={renderItem}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text>No conversations yet</Text>
              </View>
            }
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    marginBottom: 16,
    color: '#d32f2f',
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 10,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  header: {
    backgroundColor: '#f5f5f5',
    elevation: 0,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
  },
  listContent: {
    padding: 8,
    paddingBottom: 16,
  },
  listItem: {
    marginVertical: 4,
    borderRadius: 8,
    backgroundColor: 'white',
    elevation: 2,
    overflow: 'hidden',
  },
  avatarContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#e0e0e0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarIcon: {
    width: 30,
    height: 30,
  },
  rightContainer: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginRight: 12,
  },
  time: {
    fontSize: 12,
    marginBottom: 4,
    color: '#666',
  },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
});

export default ConversationsScreen;
