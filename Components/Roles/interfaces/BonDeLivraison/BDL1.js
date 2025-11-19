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
  Animated 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import axios from 'axios';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { URL } from '@env';

const { width } = Dimensions.get('window');

const BDL1 = () => {
  const navigation = useNavigation();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [scrollY] = useState(new Animated.Value(0));

  const Navigate = useCallback(() => {
    navigation.navigate('BDL2');
  }, [navigation]);

  useFocusEffect(
    React.useCallback(() => {
      const fetchData = async () => {
        try {
          const userId = await AsyncStorage.getItem('userId');
          console.log(userId);
          const clientData = {
            id: userId,
          };

          const response = await axios.post(
            `${URL}/phpfolderv2/getbons.php`,
            JSON.stringify(clientData),
            {
              headers: {
                'Content-Type': 'application/json',
              },
            }
          );
          setData(response.data.userData || []);
          console.log(response.data.message);
        } catch (error) {
          console.log('Error fetching data:', error);
          setData([]);
        } finally {
          setLoading(false);
        }
      };
      fetchData();
    }, [])
  );

  const handlePress = async (user) => {
    try {
      const responses = await axios.post(
        `${URL}/phpfolderv2/getlignecommande.php`,
        {
          idcmdcount: user.id_commande,
        },
        {
          responseType: 'json',
        }
      );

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
            <h1>Note ${user.id_bonlivraison} Details</h1>
            <table>
              <tr>
                <td><strong>Order:</strong> ${user.id_commande}</td>
                <td><strong>ID Client:</strong> ${user.id_client}</td>
              </tr>
              <tr>
                <td><strong>Operator:</strong> ${user.id_operateur}</td>
                <td><strong>Delivery Person:</strong> ${user.id_livreur}</td>
              </tr>
              <tr>
                <td><strong>First Name:</strong> ${user.nom_client}</td>
                <td><strong>Second Name:</strong> ${user.prenom_client}</td>
              </tr>
              <tr>
                <td><strong>Localization:</strong> ${user.localisation}</td>
                <td><strong>Total Amount:</strong> ${user.montant_totale}</td>
              </tr>
              <tr>
                <td><strong>Delivery Date:</strong> ${user.date_livraison}</td>
              </tr>
            </table>
            <h2>Products</h2>
            <table>
              <thead>
                <tr>
                  <th>ID Product</th>
                  <th>Label</th>
                  <th>Category Name</th>
                  <th>Quantity</th>
                  <th>Price</th>
                  <th>TVA</th>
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
        console.log('Error printing and sharing:', error);
      }
    } catch (error) {
      console.log('Error fetching line items:', error);
    }
  };

  const filteredData = data.filter(item => {
    const searchLower = searchQuery.toLowerCase();
    return (
      item.nom_client.toLowerCase().includes(searchLower) ||
      item.prenom_client.toLowerCase().includes(searchLower) ||
      item.id_bonlivraison.toString().includes(searchLower) ||
      item.localisation.toLowerCase().includes(searchLower)
    );
  });

  const renderNoteItem = ({ item, index }) => {
    const scale = scrollY.interpolate({
      inputRange: [-1, 0, (index * 200), (index * 200) + 100],
      outputRange: [1, 1, 1, 0.95],
      extrapolate: 'clamp'
    });
    
    return (
      <Animated.View style={[styles.noteItemContainer, { transform: [{ scale }] }]}>
        <TouchableOpacity 
          style={styles.noteItem} 
          onPress={() => handlePress(item)}
          activeOpacity={0.7}
        >
          <View style={styles.noteHeader}>
            <View style={styles.clientInfoContainer}>
              <Text style={styles.clientName}>{item.nom_client} {item.prenom_client}</Text>
              <Text style={styles.noteDate}>
                <Ionicons name="calendar-outline" size={14} color="#6B7280" /> {item.date_livraison}
              </Text>
            </View>
            <View style={styles.noteAmountContainer}>
              <Text style={styles.noteAmount}>{item.montant_totale} MAD</Text>
            </View>
          </View>
          
          <View style={styles.divider} />
          
          <View style={styles.noteDetails}>
            <View style={styles.detailItem}>
              <Ionicons name="document-text-outline" size={16} color="#6B7280" />
              <Text style={styles.detailText}>Note: {item.id_bonlivraison}</Text>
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
            <TouchableOpacity 
              style={styles.pdfButton} 
              onPress={() => handlePress(item)}
              activeOpacity={0.8}
            >
              <Ionicons name="document-text-outline" size={18} color="white" />
              <Text style={styles.buttonText}>Generate PDF</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const stats = [
    { 
      title: "Total Notes", 
      value: data ? data.length.toString() : "0", 
      icon: "document-text-outline", 
      colors: ["#6366F1", "#4F46E5"] 
    },
    { 
      title: "Total Amount", 
      value: `${data ? data.reduce((total, item) => total + parseFloat(item.montant_totale || 0), 0).toFixed(2) : "0.00"} MAD`, 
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
          placeholder="Search notes..."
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
        <Text style={styles.title}>Your Notes</Text>
        <TouchableOpacity 
          style={styles.addButton} 
          onPress={Navigate}
          activeOpacity={0.8}
        >
          <Ionicons name="add" size={20} color="white" />
          <Text style={styles.addButtonText}>New Note</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );

  const renderEmptyList = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="document-text" size={64} color="#D1D5DB" />
      <Text style={styles.emptyTitle}>No Notes Found</Text>
      <Text style={styles.emptyText}>
        {searchQuery ? "Try a different search term" : "Add your first note to get started"}
      </Text>
      {!searchQuery && (
        <TouchableOpacity 
          style={styles.emptyAddButton} 
          onPress={Navigate}
          activeOpacity={0.8}
        >
          <Text style={styles.emptyAddButtonText}>Add Note</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F9FAFB" />
      
      <Animated.FlatList
        data={filteredData}
        renderItem={renderNoteItem}
        keyExtractor={(item) => item.id_bonlivraison.toString()}
        contentContainerStyle={[
          styles.noteList,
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
  noteList: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  emptyList: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  noteItemContainer: {
    marginBottom: 16,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  noteItem: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
  },
  noteHeader: {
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
  noteDate: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  noteAmountContainer: {
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#111827',
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 12,
  },
  noteDetails: {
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
    justifyContent: 'center',
  },
  pdfButton: {
    backgroundColor: '#4F46E5',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    flex: 1,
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
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 18,
    color: '#6B7280',
  },
});

export default BDL1;