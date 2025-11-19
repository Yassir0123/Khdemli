import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  Image, 
  TouchableOpacity, 
  StyleSheet, 
  Dimensions,
  StatusBar,
  ScrollView,
  ActivityIndicator
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { URL } from '@env';

// Get device dimensions
const { width, height } = Dimensions.get('window');

// Simple scale function for Android 6 compatibility
const scale = Math.min(width, height) / 360; // Base on common Android 6 device size

const Login = () => {
  const navigation = useNavigation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  // Save user data
  const saveUserData = async (id, email, nom, prenom) => {
    try {
      await AsyncStorage.setItem('userId', id.toString());
      await AsyncStorage.setItem('email', email);
      const fullName = `${nom} ${prenom}`;
      await AsyncStorage.setItem('fullname', fullName);
      console.log('User data saved successfully!');
      console.log(fullName);
    } catch (error) {
      console.error('Error saving user data:', error);
    }
  };

const handleLogin = async () => {
  try {
    setErrorMessage('');
    setIsLoading(true);
    
    console.log("Starting login process...");
    
    if (!email.includes('@')) {
      setErrorMessage('Invalid email');
      setIsLoading(false);
      return;
    }
    
    const emailParts = email.split('@');
    const domain = emailParts[1];

    const validDomains = [
      'vendeur.com', 
      'commerciale.com', 
      'livreur.com', 
      'comptable.com', 
      'receptionist.com', 
      'operateur.com',
      'achat.com'
    ];
    
    if (!validDomains.includes(domain)) {
      setErrorMessage('Invalid email domain.');
      setIsLoading(false);
      return;
    }

    // Debug: Log what we're sending
    console.log('Sending request with:', {
      email: email,
      password: password,
      domain: domain
    });

    // Try the request with different approaches
    let response;
    
    try {
      // First attempt: POST with JSON (as you currently have)
      console.log('Attempting POST with JSON...');
      response = await axios({
        method: 'post',
        url: 'https://logicom.kesug.com/phpfolder/login.php',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        data: JSON.stringify({
          email: email,
          password: password,
        }),
        timeout: 10000,
      });
      
      console.log('POST JSON Response:', response.data);
      
    } catch (jsonError) {
      console.log('JSON POST failed, trying form data...', jsonError.message);
      
      // Second attempt: POST with form data
      const formData = new FormData();
      formData.append('email', email);
      formData.append('password', password);
      
      response = await axios({
        method: 'post',
        url: 'https://logicom.kesug.com/phpfolder/login.php',
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        data: formData,
        timeout: 10000,
      });
      
      console.log('Form Data Response:', response.data);
    }

    setIsLoading(false);
    
    // Check if response exists and has data
    if (!response || !response.data) {
      console.error('No response data received');
      setErrorMessage('No response from server');
      return;
    }
    
    console.log('Final response data:', response.data);
    
    // Handle different response formats
    if (response.data.message === 'Login successful') {
      await saveUserData(
        response.data.id,
        email,
        response.data.nom,
        response.data.prenom
      );
      navigation.navigate('RoleNavigation', { userRole: domain });
    } else if (response.data.error) {
      setErrorMessage(response.data.error);
    } else {
      setErrorMessage('Invalid login credentials.');
    }
    
  } catch (error) {
    console.error('Complete error object:', error);
    console.error('Error response:', error.response?.data);
    console.error('Error status:', error.response?.status);
    console.error('Error headers:', error.response?.headers);
    
    setIsLoading(false);
    
    if (error.response) {
      // Server responded with error status
      if (error.response.status === 400) {
        setErrorMessage('Bad request. Please check your credentials.');
      } else if (error.response.status === 500) {
        setErrorMessage('Server error. Please try again later.');
      } else {
        setErrorMessage(`Server error: ${error.response.status}`);
      }
    } else if (error.request) {
      // Request was made but no response received
      setErrorMessage('No response from server. Check your internet connection.');
    } else {
      // Something else happened
      setErrorMessage('Connection error. Please try again.');
    }
  }
};
  
  const handleForgotPassword = () => {
    navigation.navigate('PSforgotten');
  };
// Add this function to your Login component for debugging
const testEndpoint = async () => {
  try {
    console.log('Testing endpoint...');
    
    // Test 1: GET request (like your working browser test)
    const getResponse = await axios.get(
      'https://logicom.kesug.com/phpfolder/login.php?email=salim@vendeur.com&password=123456'
    );
    console.log('GET Response:', getResponse.data);
    
    // Test 2: POST with JSON
    const postJsonResponse = await axios({
      method: 'post',
      url: 'https://logicom.kesug.com/phpfolder/login.php',
      headers: {
        'Content-Type': 'application/json',
      },
      data: JSON.stringify({
        email: 'salim@vendeur.com',
        password: '123456',
      }),
    });
    console.log('POST JSON Response:', postJsonResponse.data);
    
    // Test 3: Debug mode
    const debugResponse = await axios.get(
      'https://logicom.kesug.com/phpfolder/login.php?debug=1'
    );
    console.log('Debug Response:', debugResponse.data);
    
  } catch (error) {
    console.error('Test failed:', error.response?.data || error.message);
  }
};

// Add a test button to your form (temporary)

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#f0f4f3"  barStyle="dark-content"   />
      
      
      <ScrollView 
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.innerContainer}>
          <Image 
            source={require('../img/Authentication-bro.png')} 
            style={styles.image}
            resizeMode="contain" 
          />
          
          <Text style={styles.title}>Login</Text>

          <View style={styles.form}>
            <Text style={styles.label}>Email</Text>
            <View style={styles.inputContainer}>
              <TextInput
                style={styles.input}
                placeholder="Enter your email"
                onChangeText={(text) => setEmail(text)}
                value={email}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <Text style={styles.label}>Password</Text>
            <View style={styles.inputContainer}>
              <TextInput
                style={styles.input}
                placeholder="Enter your password"
                onChangeText={(text) => setPassword(text)}
                secureTextEntry={true}
                value={password}
              />
              
              {/* Uncomment if you want to enable forgot password
              <Text 
                style={styles.forgotPassword} 
                onPress={handleForgotPassword}
              >
                Forgot password?
              </Text>
              */}
            </View>
            
            {errorMessage ? (
              <Text style={styles.errorMessage}>{errorMessage}</Text>
            ) : null}

            <TouchableOpacity 
              style={styles.button} 
              onPress={handleLogin}
              disabled={isLoading}
              activeOpacity={0.7}
            >
              {isLoading ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <Text style={styles.buttonText}>Connect</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.button, { backgroundColor: 'blue', marginTop: 10 }]} 
              onPress={testEndpoint}
            >
              <Text style={styles.buttonText}>Test Endpoint</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0f4f3',
  },
  scrollContainer: {
    flexGrow: 1,
  },
  innerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: width * 0.05,
    paddingVertical: height * 0.05,
    minHeight: height,
  },
  image: {
    width: Math.min(width * 0.7, 300),
    height: Math.min(height * 0.4, 190),
    marginBottom: height * 0.02,
  },
  title: {
    fontSize: Math.min(30 * scale, 30),
    fontWeight: 'bold',
    marginBottom: height * 0.03,
  },
  form: {
    width: '100%',
    maxWidth: 400,
  },
  label: {
    fontSize: Math.min(16 * scale, 16),
    fontWeight: 'bold',
    marginBottom: height * 0.01,
  },
  inputContainer: {
    width: '100%',
    marginBottom: height * 0.02,
  },
  input: {
    backgroundColor: '#f5f5f5',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 10,
    paddingVertical: height * 0.015,
    paddingHorizontal: width * 0.05,
    fontSize: Math.min(16 * scale, 16),
  },
  forgotPassword: {
    color: '#46a6bf',
    textAlign: 'right',
    marginTop: height * 0.01,
    fontSize: Math.min(14 * scale, 14),
  },
  errorMessage: {
    color: 'red',
    fontSize: Math.min(16 * scale, 16),
    marginTop: height * 0.01,
    marginBottom: height * 0.01,
    textAlign: 'center',
  },
  button: {
    backgroundColor: 'black',
    borderRadius: 10,
    paddingVertical: height * 0.015,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    marginTop: height * 0.02,
    height: 50 * scale,
    elevation: 3, // Android shadow
  },
  buttonText: {
    color: '#ffffff',
    fontSize: Math.min(18 * scale, 18),
    fontWeight: 'bold',
  },
});

export default Login; 