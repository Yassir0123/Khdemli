import React, { useEffect, useState, useCallback } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  SafeAreaView, 
  FlatList, 
  StatusBar, 
  Dimensions, 
  Animated,
  Alert,
  Modal
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import axios from 'axios';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { URL } from '@env';

const { width } = Dimensions.get('window');

const VosCommandes = () => {
  const navigation = useNavigation();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingUser, setEditingUser] = useState(null);
  const [roleUser, setRoleUser] = useState();
  const [editedData, setEditedData] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const [scrollY] = useState(new Animated.Value(0));
  const [statistics, setStatistics] = useState([]);
  
  // New state for validation feedback
  const [showValidationModal, setShowValidationModal] = useState(false);
  const [validatedOrder, setValidatedOrder] = useState(null);
  const [validationAnimation] = useState(new Animated.Value(0));
  
  const Navigate = useCallback(() => { 
    navigation.navigate('Client');
  }, [navigation]);

  useFocusEffect(
    React.useCallback(() => {
      const fetchData = async () => {
        const userId = await AsyncStorage.getItem('userId');
        const email = await AsyncStorage.getItem('email');
        const emailParts = email.split('@');
        const domain = emailParts[1];
        setRoleUser(domain);

        try {
          const response = await axios.post(
            `${URL}/phpfolderv2/getcommands.php`,
            {
              userid: userId,
              email: email,
            },
            {
              responseType: 'json',
            }
          );
          try {
            const responser = await axios.post(
              `${URL}/phpfolderv2/getstatistics.php`,
              {
                userid: userId,
                email: email,
              },
              {
                responseType: 'json',
              }
            );
            console.log(responser.data);
            setStatistics({
              totalProductsSold: responser.data.totalProductsSold,
              totalCommandsValidated: responser.data.totalCommandsValidated,
              totalAmountValidated: responser.data.totalAmountValidated,
              totalmtdate: responser.data.totalmtdate,
              totalcmddate: responser.data.totalcmddate,
            });
            console.log(statistics);
          } catch (error) {
            console.error('Error:', error);
          }
          if (response.data.message === 'got data') {
            setData(response.data.userData);
          } else {
            console.log('nothing'); 
          }

          setLoading(false);
        } catch (error) {
          setLoading(false);
        }
      };

      fetchData();
    }, [])
  );

  const role = roleUser === 'vendeur.com';

  // Function to show validation success
  const showValidationSuccess = (order) => {
    setValidatedOrder(order);
    setShowValidationModal(true);
    
    // Start animation
    Animated.sequence([
      Animated.timing(validationAnimation, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.delay(2000),
      Animated.timing(validationAnimation, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      })
    ]).start(() => {
      setShowValidationModal(false);
      setValidatedOrder(null);
    });
  };

  const handleUser = async (user, action) => {
    setEditingUser(user);
    const clientData = {
      idcmdcount: user.id_commande,
      nom: user.nom_client,
      prenom: user.prenom_client,
      localisation: user.localisation,
      date_livraison: user.date_livraison,
      id_client: user.id_client,
      id_vendeur: user.id_vendeur,
      montanttotale: user.montant_totale,
      id_commerciale: user.id_commerciale,
      action: 1,
      modify: 1,
    };
  
    if (action === 0) {
      navigation.navigate('Commanded', { clientData });
    } else if (action === 1) {
      const userId = await AsyncStorage.getItem('userId');
      const email = await AsyncStorage.getItem('email');
   
      try {
        const response = await axios.post(
          `${URL}/phpfolderv2/addcommande.php`,
          JSON.stringify(clientData),
          {
            headers: {
              'Content-Type': 'application/json',
            },
          }
        );
        console.log(response.data);
        
        // Show validation success feedback
        showValidationSuccess(user);
        
        // Optionally refresh the data to reflect changes
        // You can uncomment this if you want to refresh the list
        // fetchData();
        
      } catch (error) {
        console.error('Validation error:', error);
        Alert.alert('Error', 'Failed to validate the order. Please try again.');
      }
    } else if (action === 2) {
      let responses = [];
  
      try {
        responses = await axios.post(
          `${URL}/phpfolderv2/getlignecommande.php`,
          {
            idcmdcount: user.id_commande,
          },
          {
            responseType: 'json',
          }
        );
      } catch (error) {
        setLoading(false);
      }
   
      const pdfContent = `
        <html>
          <head>
            <style>
              table {
                width: 100%;
                border-collapse: collapse;
              }
              th, td {
                border: 1px solid #000;
                padding: 8px;
                text-align: center;
              }
            </style>
          </head>
          <body>
            <h1>Commande Details</h1>
            <table>
              <tr>
                <td><strong>ID:</strong> ${user.id_commande}</td>
                <td><strong>ID Client:</strong> ${user.id_client}</td>
              </tr>
              <tr>
                <td><strong>Nom:</strong> ${user.nom_client}</td>
                <td><strong>Prénom:</strong> ${user.prenom_client}</td>
              </tr>
              <tr>
                <td><strong>Localisation:</strong> ${user.localisation}</td>
                <td><strong>Montant Total:</strong> ${user.montant_totale}</td>
              </tr>
              <tr>
                <td><strong>Date Livraison:</strong> ${user.date_livraison}</td>
              </tr>
            </table>
            <h2>Produits</h2>
            <table>
              <thead>
                <tr>
                  <th>id_produit</th>
                  <th>libeller</th>
                  <th>nom_categorie</th>
                  <th>quantiter</th>
                  <th>prix</th>
                  <th>tva</th>
                </tr>
              </thead>
              <tbody>
                ${responses.data.userData.map((item) => `
                  <tr>
                    <td>${item.id_produit}</td>
                    <td>${item.libeller}</td>
                    <td>${item.nom_categorie}</td>
                    <td>${item.quantiter}${['charcuterie', 'gourmet'].includes(item.nom_categorie.toLowerCase()) ? ' g' : ''}</td>
                    <td>${item.prix}</td>
                    <td>${item.tva}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </body>
        </html>
      `;
  
      try {
        const { uri } = await Print.printToFileAsync({ html: pdfContent });
        await Sharing.shareAsync(uri);
      } catch (error) {
        console.error('Error printing and sharing:', error);
      }
    }
  };

  const filteredData = data.filter(item => {
    const searchLower = searchQuery.toLowerCase();
    return (
      item.nom_client.toLowerCase().includes(searchLower) ||
      item.prenom_client.toLowerCase().includes(searchLower) ||
      item.id_commande.toString().includes(searchLower) ||
      item.localisation.toLowerCase().includes(searchLower)
    );
  });

  const renderOrderItem = ({ item, index }) => {
    const scale = scrollY.interpolate({
      inputRange: [-1, 0, (index * 200), (index * 200) + 100],
      outputRange: [1, 1, 1, 0.95],
      extrapolate: 'clamp'
    });
    
    return (
      <Animated.View style={[styles.orderItemContainer, { transform: [{ scale }] }]}>
        <TouchableOpacity 
          style={styles.orderItem} 
          onPress={() => handleUser(item, 0)}
          activeOpacity={0.7}
        >
          <View style={styles.orderHeader}>
            <View style={styles.clientInfoContainer}>
              <Text style={styles.clientName}>{item.nom_client} {item.prenom_client}</Text>
              <Text style={styles.orderDate}>
                <Ionicons name="calendar-outline" size={14} color="#6B7280" /> {item.date_livraison}
              </Text>
            </View>
            <View style={styles.orderAmountContainer}>
              <Text style={styles.orderAmount}>{item.montant_totale} MAD</Text>
            </View>
          </View>
          
          <View style={styles.divider} />
          
          <View style={styles.orderDetails}>
            <View style={styles.detailItem}>
              <Ionicons name="barcode-outline" size={16} color="#6B7280" />
              <Text style={styles.detailText}>ID: {item.id_commande}</Text>
            </View>
            <View style={styles.detailItem}>
              <Ionicons name="person-outline" size={16} color="#6B7280" />
              <Text style={styles.detailText}>Client: {item.id_client}</Text>
            </View>
            <View style={styles.detailItem}>
              <Ionicons name="location-outline" size={16} color="#6B7280" />
              <Text style={styles.detailText}>{item.localisation}</Text>
            </View>
          </View>
          
          <View style={styles.actionButtons}>
            {!role && (
              <TouchableOpacity 
                style={styles.validateButton} 
                onPress={() => handleUser(item, 1)}
                activeOpacity={0.8}
              >
                <Ionicons name="checkmark-circle-outline" size={18} color="white" />
                <Text style={styles.buttonText}>Validate</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity 
              style={styles.pdfButton} 
              onPress={() => handleUser(item, 2)}
              activeOpacity={0.8}
            >
              <Ionicons name="document-text-outline" size={18} color="white" />
              <Text style={styles.buttonText}>PDF</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  // Validation Success Modal Component
  const ValidationSuccessModal = () => {
    const scale = validationAnimation.interpolate({
      inputRange: [0, 1],
      outputRange: [0.3, 1],
    });

    const opacity = validationAnimation.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 1],
    });

    return (
      <Modal
        visible={showValidationModal}
        transparent={true}
        animationType="none"
        onRequestClose={() => setShowValidationModal(false)}
      >
        <View style={styles.modalOverlay}>
          <Animated.View 
            style={[
              styles.validationModalContainer,
              {
                transform: [{ scale }],
                opacity,
              }
            ]}
          >
            <LinearGradient
              colors={['#10B981', '#059669']}
              style={styles.validationModalContent}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 1}}
            >
              <View style={styles.successIconContainer}>
                <Ionicons name="checkmark-circle" size={60} color="white" />
              </View>
              
              <Text style={styles.validationTitle}>Order Validated!</Text>
              
              {validatedOrder && (
                <View style={styles.validatedOrderInfo}>
                  <Text style={styles.validatedOrderText}>
                    Order #{validatedOrder.id_commande}
                  </Text>
                  <Text style={styles.validatedClientText}>
                    {validatedOrder.nom_client} {validatedOrder.prenom_client}
                  </Text>
                  <Text style={styles.validatedAmountText}>
                    {validatedOrder.montant_totale} MAD
                  </Text>
                </View>
              )}
              
              <View style={styles.successMessage}>
                <Text style={styles.successMessageText}>
                  The command has been successfully validated and processed.
                </Text>
              </View>
            </LinearGradient>
          </Animated.View>
        </View>
      </Modal>
    );
  };

  const stats = [
    { 
      title: "Total Orders", 
      value: data.length.toString(), 
      icon: "cart-outline", 
      colors: ["#6366F1", "#4F46E5"] 
    },
    { 
      title: "Total Amount", 
      value: `€${data.reduce((total, item) => total + parseFloat(item.montant_totale || 0), 0).toFixed(2)}`, 
      icon: "cash-outline", 
      colors: ["#10B981", "#059669"] 
    },
  ];

  const renderStatItem = ({ item }) => (
    <LinearGradient 
      colors={item.colors} 
      style={styles.statItem} 
      start={{x: 0, y: 0}} 
      end={{x: 1, y: 1}}
      borderRadius={16}
    >
      <View style={styles.statIconContainer}>
        <Ionicons name={item.icon} size={24} color="white" />
      </View>
      <Text style={styles.statValue}>{item.value}</Text>
      <Text style={styles.statTitle}>{item.title}</Text>
    </LinearGradient>
  );

  const headerOpacity = scrollY.interpolate({
    inputRange: [0, 60],
    outputRange: [1, 0.9],
    extrapolate: 'clamp',
  });

  const headerTranslate = scrollY.interpolate({
    inputRange: [0, 100],
    outputRange: [0, -10],
    extrapolate: 'clamp',
  });

  const renderListHeader = () => (
    <Animated.View style={[
      styles.headerContainer, 
      { 
        opacity: headerOpacity,
        transform: [{ translateY: headerTranslate }]
      }
    ]}>
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#6B7280" />
        <TextInput 
          style={styles.searchInput}
          placeholder="Search orders..."
          placeholderTextColor="#9CA3AF"
          onChangeText={(text) => setSearchQuery(text)}
          value={searchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={20} color="#6B7280" />
          </TouchableOpacity>
        )}
      </View>
      
      <FlatList
        data={stats}
        renderItem={renderStatItem}
        keyExtractor={(item) => item.title}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.statsContainer}
      />
      
      <View style={styles.titleContainer}>
        <Text style={styles.title}>Your Orders</Text>
        <TouchableOpacity 
          style={styles.addButton} 
          onPress={Navigate}
          activeOpacity={0.8}
        >
          <Ionicons name="add" size={20} color="white" />
          <Text style={styles.addButtonText}>New Order</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );

  const renderEmptyList = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="cart" size={64} color="#D1D5DB" />
      <Text style={styles.emptyTitle}>No Orders Found</Text>
      <Text style={styles.emptyText}>
        {searchQuery ? "Try a different search term" : "Add your first order to get started"}
      </Text>
      {!searchQuery && (
        <TouchableOpacity 
          style={styles.emptyAddButton} 
          onPress={Navigate}
          activeOpacity={0.8}
        >
          <Text style={styles.emptyAddButtonText}>Add Order</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F9FAFB" />
      
      <Animated.FlatList
        data={filteredData}
        renderItem={renderOrderItem}
        keyExtractor={(item) => item.id_commande.toString()}
        contentContainerStyle={[
          styles.orderList,
          filteredData.length === 0 && styles.emptyList
        ]}
        ListHeaderComponent={renderListHeader}
        ListEmptyComponent={renderEmptyList}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        scrollEventThrottle={16}
      />

      {/* Validation Success Modal */}
      <ValidationSuccessModal />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  headerContainer: {
    paddingTop: 8,
    backgroundColor: '#F9FAFB',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    margin: 16,
    paddingHorizontal: 16,
    height: 48,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: '#1F2937',
    fontWeight: '400',
  },
  statsContainer: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  statItem: {
    padding: 16,
    marginRight: 12,
    width: width / 2 - 24,
    minHeight: 120,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 22,
    fontWeight: 'bold',
    color: 'white',
    marginTop: 8,
  },
  statTitle: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 14,
    fontWeight: '500',
  },
  titleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 16,
    marginTop: 8,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#111827',
  },
  addButton: {
    backgroundColor: '#4F46E5',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  addButtonText: {
    color: 'white',
    fontWeight: '600',
    marginLeft: 6,
  },
  orderList: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  emptyList: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  orderItemContainer: {
    marginBottom: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  orderItem: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  clientInfoContainer: {
    flex: 1,
  },
  clientName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  orderDate: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  orderAmountContainer: {
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 12,
  },
  orderDetails: {
    marginBottom: 16,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailText: {
    fontSize: 14,
    color: '#4B5563',
    marginLeft: 8,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  validateButton: {
    backgroundColor: '#10B981',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    flex: 1,
    marginRight: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 2,
  },
  pdfButton: {
    backgroundColor: '#4F46E5',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    flex: 1,
    marginLeft: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 2,
  },
  buttonText: {
    color: 'white',
    fontWeight: '600',
    marginLeft: 6,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  emptyAddButton: {
    backgroundColor: '#4F46E5',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 24,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  emptyAddButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
  },
  // New styles for validation modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  validationModalContainer: {
    margin: 20,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  validationModalContent: {
    padding: 30,
    alignItems: 'center',
    minWidth: 280,
  },
  successIconContainer: {
    marginBottom: 20,
  },
  validationTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 20,
    textAlign: 'center',
  },
  validatedOrderInfo: {
    alignItems: 'center',
    marginBottom: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 16,
    width: '100%',
  },
  validatedOrderText: {
    fontSize: 18,
    fontWeight: '600',
    color: 'white',
    marginBottom: 4,
  },
  validatedClientText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 4,
  },
  validatedAmountText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  successMessage: {
    alignItems: 'center',
  },
  successMessageText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    lineHeight: 22,
  },
});

export default VosCommandes;  