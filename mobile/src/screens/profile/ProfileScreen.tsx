import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { Text, Avatar, TextInput, useTheme, Button, Divider, ActivityIndicator } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../../context/AuthContext';
import { RootStackParamList } from '../../navigation/types';
import { usersApi } from '../../services/api';

type ProfileScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Profile'>;

const ProfileScreen = () => {
  const theme = useTheme();
  const navigation = useNavigation<ProfileScreenNavigationProp>();
  const { user, logout } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    username: user?.username || '',
    email: user?.email || '',
    status: 'Hey there! I am using Vedaz Chat', // Default status if not provided
  });

  useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        username: user.username || '',
        email: user.email || '',
      }));
    }
  }, [user]);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout error:', error);
      Alert.alert('Error', 'Failed to logout. Please try again.');
    }
  };

  const handleUpdateProfile = async () => {
    if (!formData.username.trim()) {
      Alert.alert('Error', 'Username cannot be empty');
      return;
    }

    setIsLoading(true);
    try {
      // TODO: Replace with actual API call when backend is ready
      // await usersApi.updateProfile(formData);
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      Alert.alert('Success', 'Profile updated successfully');
      setIsEditing(false);
    } catch (error) {
      console.error('Update profile error:', error);
      Alert.alert('Error', 'Failed to update profile. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const formatJoinDate = (dateString?: string) => {
    if (!dateString) return 'Member for a while';
    const date = new Date(dateString);
    return `Joined in ${date.toLocaleString('default', { month: 'long' })} ${date.getFullYear()}`;
  };

  if (!user) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView 
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.contentContainer}
    >
      <View style={styles.avatarContainer}>
        <Avatar.Icon 
          size={120} 
          icon="account" 
          style={[styles.avatar, { backgroundColor: theme.colors.primary }]}
          color="white"
        />
        
        {isEditing ? (
          <TextInput
            label="Username"
            value={formData.username}
            onChangeText={(text) => setFormData({...formData, username: text})}
            style={[styles.input, { backgroundColor: theme.colors.surface }]}
            mode="outlined"
            disabled={isLoading}
          />
        ) : (
          <Text style={[styles.name, { color: theme.colors.onSurface, marginTop: 10 }]}>
            {user.username}
          </Text>
        )}
        
        {isEditing ? (
          <TextInput
            label="Status"
            value={formData.status}
            onChangeText={(text) => setFormData({...formData, status: text})}
            style={[styles.input, { backgroundColor: theme.colors.surface, marginTop: 10 }]}
            mode="outlined"
            disabled={isLoading}
          />
        ) : (
          <Text style={[styles.status, { color: theme.colors.onSurfaceVariant, fontStyle: 'italic', marginTop: 5 }]}>
            {formData.status}
          </Text>
        )}
      </View>

      <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.sectionTitle, { color: theme.colors.primary }]}>
          Account Information
        </Text>
        
        <View style={styles.infoItem}>
          <Text style={[styles.label, { color: theme.colors.onSurfaceVariant, fontSize: 14, marginBottom: 5 }]}>
            Email
          </Text>
          {isEditing ? (
            <TextInput
              value={formData.email}
              onChangeText={(text) => setFormData({...formData, email: text})}
              style={[styles.input, { backgroundColor: theme.colors.background }]}
              mode="outlined"
              disabled={true}
              keyboardType="email-address"
            />
          ) : (
            <Text style={[styles.value, { color: theme.colors.onSurface, fontSize: 16 }]}>
              {user.email}
            </Text>
          )}
        </View>
        
        <Divider style={styles.divider} />
        
        <View style={styles.infoItem}>
          <Text style={[styles.label, { color: theme.colors.onSurfaceVariant, fontSize: 14, marginBottom: 5 }]}>
            Member Since
          </Text>
          <Text style={[styles.value, { color: theme.colors.onSurface, fontSize: 16, opacity: 0.7 }]}>
            {formatJoinDate(user.createdAt as string)}
          </Text>
        </View>
      </View>

      <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.sectionTitle, { color: theme.colors.primary }]}>
          Account Actions
        </Text>
        
        {isEditing ? (
          <View style={styles.buttonGroup}>
            <Button
              mode="contained"
              onPress={handleUpdateProfile}
              style={[styles.button, { marginRight: 10, flex: 1 }]}
              loading={isLoading}
              disabled={isLoading}
            >
              Save Changes
            </Button>
            <Button
              mode="outlined"
              onPress={() => {
                setFormData({
                  username: user.username || '',
                  email: user.email || '',
                  status: 'Hey there! I am using Vedaz Chat'
                });
                setIsEditing(false);
              }}
              style={[styles.button, { flex: 1 }]}
              disabled={isLoading}
            >
              Cancel
            </Button>
          </View>
        ) : (
          <Button
            mode="contained"
            onPress={() => setIsEditing(true)}
            style={styles.button}
            icon="pencil"
          >
            Edit Profile
          </Button>
        )}
        
        <Button
          mode="outlined"
          onPress={() => navigation.navigate('ChangePassword' as never)}
          style={styles.button}
          icon="lock"
          disabled={isLoading}
        >
          Change Password
        </Button>
      </View>

      <Button
        mode="contained"
        onPress={handleLogout}
        style={[styles.logoutButton, { backgroundColor: theme.colors.error }]}
        labelStyle={{ color: 'white' }}
        icon="logout"
        loading={isLoading}
        disabled={isLoading}
      >
        Logout
      </Button>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  contentContainer: {
    padding: 20,
    paddingTop: 80,  // Added more top padding to move content down
    paddingBottom: 40,
  },
  avatarContainer: {
    alignItems: 'center',
    marginBottom: 20,
    width: '100%',
  },
  avatar: {
    marginBottom: 16,
  },
  name: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  status: {
    fontSize: 16,
    opacity: 0.7,
    textAlign: 'center',
  },
  section: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  infoItem: {
    marginBottom: 12,
  },
  label: {
    fontSize: 14,
    marginBottom: 4,
  },
  value: {
    fontSize: 16,
  },
  input: {
    width: '100%',
    marginBottom: 10,
  },
  divider: {
    marginVertical: 12,
  },
  button: {
    marginBottom: 12,
  },
  buttonGroup: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  logoutButton: {
    marginTop: 8,
  },
});

export default ProfileScreen;
