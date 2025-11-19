import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, ActivityIndicator } from 'react-native';
import { FontAwesome5, Feather } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import axios from 'axios';
import { URL } from '@env';

const App = () => {
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [productCount, setProductCount] = useState(0);

  useFocusEffect(
    React.useCallback(() => {
      const fetchClientData = async () => {
        try {
          const response = await axios.post(
          `${URL}/phpfolderv2/getproductpage.php`,
            {
              responseType: 'json',
            }
          );
          const fetchedProducts = response.data;

          // Filter products with quantiter_stock <= 10
          const filteredProducts = fetchedProducts.filter(product => product.quantiter_stock <= 10);

          // Set products and count
          setProducts(filteredProducts);
          setProductCount(filteredProducts.length);
          setLoading(false);
        } catch (error) {
          console.error('Error fetching product data:', error);
          setLoading(false);
        }
      };

      fetchClientData();
    }, [])
  );

  const getStockStatusColor = (stock) => {
    if (stock <= 0) return '#FF5252';
    if (stock <= 5) return '#FFA726';
    return '#66BB6A';
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Inventory Alert</Text>
          <TouchableOpacity style={styles.notificationButton}>
            <FontAwesome5 name="bell" size={22} color="#5D5FEF" />
            {productCount > 0 && (
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationCount}>{productCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
        <Text style={styles.headerSubtitle}>Products running low on stock</Text>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#5D5FEF" />
          <Text style={styles.loadingText}>Loading inventory data...</Text>
        </View>
      ) : (
        <ScrollView 
          style={styles.productList}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.productListContent}
        >
          {products.length > 0 ? (
            products.map((product, index) => (
              <TouchableOpacity key={index} style={styles.productCard}>
                <View style={styles.productImageContainer}>
                  <Image 
                    source={{ uri: `${URL}/alx/alx/Components/Roles/interfaces/Products/${product.image}` }} 
                    style={styles.productImage}
                    //defaultSource={require('./assets/placeholder.png')} // Add a placeholder image to your assets
                  />
                </View>
                <View style={styles.productInfo}>
                  <Text style={styles.productName} numberOfLines={1}>{product.libeller}</Text>
                  <View style={styles.categoryContainer}>
                    <Feather name="tag" size={12} color="#6B7280" />
                    <Text style={styles.categoryText}>{product.nom_categorie}</Text>
                  </View>
                  <View style={styles.stockContainer}>
                    <View style={[styles.stockIndicator, { backgroundColor: getStockStatusColor(product.quantiter_stock) }]} />
                    <Text style={[styles.stockText, { color: getStockStatusColor(product.quantiter_stock) }]}>
                      {product.quantiter_stock <= 0 
                        ? 'Out of stock' 
                        : `${product.quantiter_stock} ${product.quantiter_stock === 1 ? 'unit' : 'units'} left`}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Feather name="package" size={60} color="#D1D5DB" />
              <Text style={styles.emptyStateTitle}>All Stocked Up!</Text>
              <Text style={styles.emptyStateMessage}>
                There are no products that need restocking at the moment.
              </Text>
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 15,
    elevation: 5,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  notificationButton: {
    height: 40,
    width: 40,
    borderRadius: 20,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  notificationBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  notificationCount: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  productList: {
    flex: 1,
  },
  productListContent: {
    padding: 16,
    paddingBottom: 30,
  },
  productCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginBottom: 12,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  productImageContainer: {
    width: 70,
    height: 70,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#F3F4F6',
    marginRight: 12,
  },
  productImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  productInfo: {
    flex: 1,
    justifyContent: 'space-between',
  },
  productName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  categoryContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryText: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 4,
  },
  stockContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stockIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  stockText: {
    fontSize: 13,
    fontWeight: '500',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    marginTop: 40,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateMessage: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default App;