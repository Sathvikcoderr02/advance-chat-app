import React, { useState, useEffect } from 'react';
import { 
  View, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity, 
  Text, 
  TextInput, 
  ActivityIndicator,
  RefreshControl
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { usersApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

// Define the Contact type based on the API response structure
type Contact = {
  _id: string;
  username: string;
  email?: string;
  isOnline: boolean;
  lastSeen?: string;
  status: string;
  conversationId?: string;
};

type ContactsScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Chat'>;

const ContactsScreen = () => {
  const navigation = useNavigation<ContactsScreenNavigationProp>();
  const { user } = useAuth();
  const isFocused = useIsFocused();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Simple color definitions
  const colors = {
    primary: '#6200ee',
    background: '#f5f5f5',
    surface: '#ffffff',
    text: '#000000',
    textSecondary: '#666666',
    border: '#e0e0e0',
    error: '#ff3b30',
  };

  const loadContacts = async (isRefreshing = false) => {
    try {
      if (!isRefreshing) {
        setIsLoading(true);
      } else {
        setIsRefreshing(true);
      }
      setError(null);
      
      const response = await usersApi.getUsers();
      // Filter out the current user from the contacts list
      const otherUsers = response.users.filter(u => u._id !== user?.id);
      
      // Map the API response to our Contact type
      const contactsData: Contact[] = otherUsers.map(user => ({
        ...user,
        id: user._id,
        status: user.isOnline ? 'Online' : 'Offline',
        lastSeen: user.lastSeen || 'Unknown',
      }));
      
      setContacts(contactsData);
    } catch (err) {
      console.error('Failed to load contacts:', err);
      setError('Failed to load contacts. Please try again.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };
  
  // Load contacts when the screen is focused
  useEffect(() => {
    if (isFocused) {
      loadContacts();
    }
  }, [isFocused]);
  
  const filteredContacts = contacts.filter(contact =>
    contact.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (contact.email && contact.email.toLowerCase().includes(searchQuery.toLowerCase()))
  );
  
  const handleRefresh = () => {
    loadContacts(true);
  };

  const renderItem = ({ item }: { item: Contact }) => (
    <View key={item._id}>
      <TouchableOpacity
        style={styles.listItem}
        onPress={() =>
          navigation.navigate('Chat', {
            userId: item._id,
            username: item.username,
            isOnline: item.isOnline,
            conversationId: item.conversationId
          })
        }
      >
        <View style={styles.contactRow}>
          <View style={styles.avatarContainer}>
            <MaterialCommunityIcons
              name="account-circle"
              size={48}
              color={colors.primary}
              style={styles.contactIcon}
            />
          </View>
          <View style={styles.contactInfo}>
            <View style={styles.nameRow}>
              <Text style={styles.contactName}>
                {item.username}
                {item.email && ` (${item.email})`}
              </Text>
              <MaterialCommunityIcons 
                name="message-text-outline" 
                size={22} 
                color={colors.primary} 
                style={styles.messageIcon}
              />
            </View>
            <View style={styles.statusRow}>
              <MaterialCommunityIcons 
                name={item.isOnline ? 'circle' : 'circle-outline'} 
                size={12} 
                color={item.isOnline ? '#4CAF50' : '#999'} 
                style={styles.statusIcon}
              />
              <Text style={styles.contactStatus}>
                {item.isOnline ? 'Online' : item.status}
              </Text>
            </View>
          </View>
          <MaterialCommunityIcons 
            name="chevron-right" 
            size={24} 
            color="#999" 
            style={styles.chevronIcon}
          />
        </View>
      </TouchableOpacity>
      <View style={styles.divider} />
    </View>
  );

  if (isLoading && !isRefreshing) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.errorContainer, { backgroundColor: colors.background }]}>
        <MaterialCommunityIcons 
          name="alert-circle-outline" 
          size={48} 
          color={colors.error} 
          style={styles.errorIcon}
        />
        <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
        <TouchableOpacity 
          style={[styles.retryButton, { borderColor: colors.primary }]}
          onPress={() => loadContacts()}
        >
          <Text style={[styles.retryButtonText, { color: colors.primary }]}>
            Retry
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <TextInput
            placeholder="Search contacts"
            placeholderTextColor={colors.textSecondary}
            style={[styles.searchInput, { color: colors.text }]}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>
      <FlatList
        data={filteredContacts}
        renderItem={renderItem}
        keyExtractor={item => item._id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons 
              name="account-search" 
              size={64} 
              color={colors.textSecondary} 
            />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              {searchQuery ? 'No matching contacts found' : 'No contacts available'}
            </Text>
          </View>
        }
      />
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
  errorIcon: {
    marginBottom: 16,
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    borderWidth: 1,
    borderRadius: 4,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  retryButtonText: {
    fontSize: 16,
    fontWeight: '500',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
    textAlign: 'center',
  },
  searchContainer: {
    padding: 12,
    paddingBottom: 8,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  searchBar: {
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    paddingHorizontal: 12,
    height: 40,
    justifyContent: 'center',
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    padding: 0,
    margin: 0,
  },
  listContent: {
    padding: 8,
  },
  listItem: {
    padding: 12,
    backgroundColor: '#fff',
    marginBottom: 1,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  avatarContainer: {
    position: 'relative',
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactIcon: {
    width: 48,
    height: 48,
  },
  onlineBadge: {
    width: 12,
    height: 12,
    borderRadius: 6,
    position: 'absolute',
    bottom: 0,
    right: 0,
    borderWidth: 2,
    borderColor: '#fff',
  },
  contactInfo: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  statusIcon: {
    marginRight: 4,
  },
  messageIcon: {
    marginRight: 8,
  },
  chevronIcon: {
    marginLeft: 8,
  },
  contactName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#000',
  },
  contactStatus: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  lastSeen: {
    fontSize: 12,
    color: '#999',
  },
  divider: {
    height: 1,
    backgroundColor: '#f0f0f0',
    marginLeft: 64,
  }
});

export default ContactsScreen;
