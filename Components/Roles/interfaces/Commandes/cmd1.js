import React, { useState, useRef, useEffect } from 'react';
import { View, Animated, StyleSheet, ScrollView, Image, TouchableOpacity, ActivityIndicator } from 'react-native';
import { 
  Provider as PaperProvider, 
  Appbar, 
  Card, 
  Title, 
  Paragraph, 
  List, 
  Button,
  FAB,
  Portal,
  Modal,
  useTheme,
  configureFonts,
  DefaultTheme,
  IconButton,
  Divider,
  Surface,
  Badge,
  TextInput,
  HelperText,
} from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import axios from 'axios';
import { updateProduct, AddProductToCommand, deleteProduct } from './FunctionsCRUD';
import { URL } from '@env';
import AsyncStorage from '@react-native-async-storage/async-storage';
// Custom theme setup
const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#54a599',
    accent: '#ff4081',
    background: '#f5f5f5',
    surface: '#ffffff',
    error: '#B00020',
  },
  fonts: configureFonts({
    default: {
      regular: {
        fontFamily: 'Roboto',
        fontWeight: 'normal',
      },
      medium: {
        fontFamily: 'Roboto-Medium',
        fontWeight: 'normal',
      },
      light: {
        fontFamily: 'Roboto-Light',
        fontWeight: 'normal',
      },
      thin: {
        fontFamily: 'Roboto-Thin',
        fontWeight: 'normal',
      },
    },
  }),
};

// Custom hook for slide-in animation
const useSlideInAnimation = (delay = 0) => {
  const slideAnim = useRef(new Animated.Value(-50)).current;

  React.useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 500,
      delay,
      useNativeDriver: true,
    }).start();
  }, [slideAnim, delay]);

  return slideAnim;
};

// ProductCard component
const ProductCard = ({ product, onEdit, onDelete }) => {
  const theme = useTheme();
  const {
    id_lignecommande,
    libeller,
    prix,
    quantiter,
    nom_categorie,
    description,
    images,
    tva,
    id_produit,
    carton,
    iscarton,
  } = product || {};

  return (
    <Surface style={styles.productCard}>
      <Image source={{ uri: `${URL}/${images}` }} style={styles.productImage} />
      <View style={styles.productDetails}>
        <Title style={styles.productName}>{iscarton === 1 ? `${carton} Carton ${libeller}`: libeller}</Title>
        <Paragraph style={styles.productPrice}>${prix}</Paragraph>
        <View style={styles.productMetadata}>
          <Badge size={24} style={[styles.badge, { backgroundColor: '#5D3FD3' }]}>{quantiter}</Badge>
          <Paragraph style={styles.productCategory}>{nom_categorie}</Paragraph>
        </View>
        <Paragraph style={styles.productDescription} numberOfLines={2}>{description}</Paragraph>
      </View>
      <View style={styles.productActions}>
        <TouchableOpacity onPress={() => onEdit(product)}>
          <Ionicons name="pencil" size={24} color={theme.colors.primary} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => onDelete(id_lignecommande,quantiter,id_produit,carton,iscarton)}>
          <Ionicons name="trash" size={24} color={theme.colors.error} />
        </TouchableOpacity>
      </View>
    </Surface>
  );
};

// EditProductModal component
const EditProductModal = ({ visible, product, onDismiss, onSave,specialCategories }) => {
  const [editedProduct, setEditedProduct] = useState(product || {
    libeller: '',
    prix: '',
    quantiter: 0,
    nom_categorie: '',
    description: '',
    tva: 0,
    carton: 0,
    iscarton: 0
  });
  const [quantityError, setQuantityError] = useState('');

  useEffect(() => {
    if (product) {
      setEditedProduct(product);
      setQuantityError('');
    }
  }, [product]);

  const handleSave = () => {
    if (!quantityError) {
      onSave(editedProduct);
      onDismiss();
    }
  };

  return (
    <Modal visible={visible} onDismiss={onDismiss} contentContainerStyle={styles.modalContent}>
      <Title>Edit Product</Title>
      <TextInput
        label="Name"
        value={editedProduct.libeller}
        onChangeText={(text) => setEditedProduct({ ...editedProduct, libeller: text })}
        style={styles.input}
        disabled={true}
      />
      <TextInput
        label="Price"
        value={editedProduct.prix.toString()}
        onChangeText={(text) => setEditedProduct({ ...editedProduct, prix: parseFloat(text) || 0 })}
        keyboardType="numeric"
        style={styles.input}
        disabled={true}
      />
      <TextInput
        label="Quantity"
        value={editedProduct.quantiter.toString()}
        onChangeText={(text) => setEditedProduct({ ...editedProduct, quantiter: parseInt(text) || 0 })}
        keyboardType="numeric"
        style={styles.input}
      />
      {!specialCategories.includes(editedProduct.nom_categorie) && editedProduct.iscarton !== 0 && (
        <TextInput
          label="Carton"
          value={editedProduct.carton.toString()}
          onChangeText={(text) => setEditedProduct({ ...editedProduct, carton: parseInt(text) || 0 })}
          keyboardType="numeric"
          style={styles.input}
        />
      )}
      {quantityError ? <HelperText type="error">{quantityError}</HelperText> : null}
      <TextInput
        label="Category"
        value={editedProduct.nom_categorie}
        onChangeText={(text) => setEditedProduct({ ...editedProduct, nom_categorie: text })}
        style={styles.input}
        disabled={true}
      />
      <TextInput
        label="Description"
        value={editedProduct.description}
        onChangeText={(text) => setEditedProduct({ ...editedProduct, description: text })}
        multiline
        style={styles.input}
        disabled={true}
      />
     
      <Button onPress={handleSave} mode="contained" style={styles.saveButton}>Save</Button>
      <Button onPress={onDismiss}>Cancel</Button>
    </Modal>
  );
};

// CommandScreen component
const CommandScreen = ({ route }) => {
  const specialCategories = ['fruit', 'legume', 'poissonerie', 'charcuterie', 'Laitiers', 'epice'];

  const [modalVisible, setModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [commandDate, setCommandDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const navigation = useNavigation();
  const [status, setStatus] = useState('Processing');
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [oldqt,setOldqt] = useState(0);
  const theme = useTheme();
  const [productsgotten,setProductsgotten] = useState([]);
  const slideAnim = useSlideInAnimation();
  const { clientData } = route.params;
  const [error, setError] = useState('');
  const generateRandomDescription = () => {
    const descriptions = [
      "High-quality product with excellent features.",
      "A must-have item for everyday use.",
      "Innovative design meets functionality.",
      "Perfect for both personal and professional use.",
      "Enhance your lifestyle with this amazing product."
    ];
    return descriptions[Math.floor(Math.random() * descriptions.length)];
  };

  useFocusEffect(
    React.useCallback(() => {
      const fetchClientData = async () => {
        if(clientData.action===0){
          try {
            //no need for response bc you're directly acting not expecting a response
            const response = await axios.post(
            `${URL}/phpfolderv2/deletecmd.php`,
              {
                idcmdcount: clientData.idcmdcount,
              },
              {
                responseType: 'json',
              }
            );
          } catch (error) {
            console.error('Error deleting command:', error);
          }
        }
        
        try {
          const response = await axios.post(
          `${URL}/phpfolderv2/getlignecommande.php`,
            {
              idcmdcount: clientData.idcmdcount,
            },
            {
              responseType: 'json',
            }
          );
          const responsed = await axios.post(
          `${URL}/phpfolderv2/getproductpage.php`,
            {
              responseType: 'json',
            }
          );
          setProductsgotten(responsed.data);
          
          const productsWithDescriptions = response.data.userData.map(product => ({
            ...product,
            description: generateRandomDescription()
          }));

          setProducts(productsWithDescriptions);
          calculateTotalAmount(productsWithDescriptions);
          setLoading(false);
        } catch (error) {
         // console.error('Error fetching client data:', error);
          setLoading(false);
        }
      
      };

      fetchClientData();
    }, [clientData])
  );

  const calculateTotalAmount = (products) => {
    const total = products.reduce((acc, product) => {
      let productTotal;
      if (product.iscarton === 1) {
        // For carton products: price * (quantity * carton size) * (1 + TVA)
        productTotal = product.prix * (product.quantiter * product.carton);
      } else {
        // For regular products: price * quantity * (1 + TVA)
        productTotal = product.prix * product.quantiter;
      }
      // Add TVA to the product total
      const productTotalWithTVA = productTotal + (productTotal * product.tva);
      return acc + productTotalWithTVA;
    }, 0);
    setTotalAmount(total);
  };
  const handleCancel = async () => {
    try {
      const response = await axios.post(
      `${URL}/phpfolderv2/deletecmd.php`,
        {
          idcmdcount: clientData.idcmdcount,
        },
        {
          responseType: 'json',
        }
      );
  
      if (response.data.message === 'Data deleted successfully') {
        navigation.navigate('Commanded');
      } else {
        console.log(response.data.error);
      }
    } catch (error) {
      console.error('Error deleting command:', error);
    }
  };
  
  const handlepress = async () => {
    const userId = await AsyncStorage.getItem('userId');
    const email = await AsyncStorage.getItem('email');
    const formattedDate = formatDateForSQL(commandDate);
    if(clientData.modify===0){
      console.log(clientData.id_client);
      console.log(clientData.nom);
      console.log(clientData.prenom);
      console.log(clientData.localisation);
      console.log(formattedDate); // Log the formatted date
      console.log(totalAmount);
      console.log(email); 
      const response = await axios.post(
      `${URL}/phpfolderv2/validatecmd.php`,
        {
          id: clientData.id_client,
          nom: clientData.nom,
          prenom: clientData.prenom,
          localisation: clientData.localisation,
          mt: totalAmount,
          userid: userId,
          email: email,
          date: formattedDate, // Use the formatted date
        },
        {
          responseType: 'json',
        }
      );
      
      if(response.data.message === 'Data inserted successfully'){
        navigation.navigate('OrderDelivered');
      } else {
        console.log(response.data);
      }
    }
    else{ 
      const response = await axios.post(
      `${URL}/phpfolderv2/updatevalidatecmd.php`,
        {
          idcmd: clientData.idcmdcount,
          mt: totalAmount,
          date: formattedDate, // Use the formatted date
        },
        {
          responseType: 'json',
        }
      );
      
      if(response.data.message === 'Data inserted successfully'){
        navigation.navigate('Commandes');
      } else {
        console.log(response.data);
      }
    }
  };

  const addProduct = () => {
    navigation.navigate('ScheduleDelivery', { clientData: clientData });
  };

  const editProduct = (product) => {
    if(product.iscarton ===0){
    setEditingProduct(product);
    setOldqt(product.quantiter);
    console.log('qt',oldqt);
    setEditModalVisible(true);
    }
    else{
      console.log("i have carton");
      setEditingProduct(product);
      console.log(product.quantiter);
      console.log(product.carton);
      setOldqt(product.quantiter * product.carton);
      console.log('qt',oldqt);
      setEditModalVisible(true);
    }
  };

  const saveEditedProduct = (editedProduct) => {
    const matchedProduct = productsgotten.find(p => p.id_produit === editedProduct.id_produit);
    let newQuantity, oldQuantity;
  
    if (specialCategories.includes(editedProduct.nom_categorie) || editedProduct.iscarton === 0) {
      newQuantity = editedProduct.quantiter;
      oldQuantity = oldqt;
    } else {
      newQuantity = editedProduct.quantiter * editedProduct.carton;
      oldQuantity = oldqt
    }
console.log('new quantity ; ', newQuantity);
console.log('old quantity ,',oldQuantity+matchedProduct.quantiter_stock);
    if (newQuantity > matchedProduct.quantiter_stock + oldQuantity) {
      console.log('surpassed');
      setError('The quantity exceeds available stock.');
    } else {
      console.log('not surpassed');
      const updatedProducts = products.map(p => p.id_lignecommande === editedProduct.id_lignecommande ? editedProduct : p);
      setProducts(updatedProducts);
      calculateTotalAmount(updatedProducts);
      
      const editedProd = [
        editedProduct.id_lignecommande,
        editedProduct.quantiter,
        editedProduct.id_produit,
        matchedProduct.quantiter_stock,
        editedProduct.carton,
        editedProduct.iscarton,
      ];
      console.log('toedit',editedProd);
      updateProduct(editedProd);
      setEditModalVisible(false);
      setError('');
    }
  };

  const deleteProducts = (id,quantiter,id_produit,carton,iscarton) => {
    const updatedProducts = products.filter(product => product.id_lignecommande !== id);
    setProducts(updatedProducts);
    calculateTotalAmount(updatedProducts);
    console.log(id,quantiter,id_produit);
    deleteProduct(id,quantiter,id_produit,carton,iscarton);
  };

  const onDateChange = (event, selectedDate) => {
    const currentDate = selectedDate || commandDate;
    setShowDatePicker(false);
    setCommandDate(currentDate);
  };

  const formatDateForSQL = (date) => {
    return date.toISOString().split('T')[0];
  };

  return (
    <PaperProvider theme={theme}>
      <ScrollView style={styles.container}>
        <Animated.View style={[styles.content, { transform: [{ translateY: slideAnim }] }]}>
          <Card style={styles.card}>
            <Card.Content>
              <Title style={styles.cardTitle}>Order Information</Title>
              <Divider style={styles.divider} />
              <View style={styles.commandInfo}>
                <Paragraph style={styles.commandInfoLabel}>Order ID:</Paragraph>
                <Paragraph style={styles.commandInfoValue}>CMD{clientData.idcmdcount}</Paragraph>
              </View>
              <View style={styles.commandInfo}>
                <Paragraph style={styles.commandInfoLabel}>Date:</Paragraph>
                <TouchableOpacity onPress={() => setShowDatePicker(true)}>
                  <Paragraph style={styles.commandInfoValue}>{formatDateForSQL(commandDate)}</Paragraph>
                </TouchableOpacity>
              </View>
              <View style={styles.commandInfo}>
                <Paragraph style={styles.commandInfoLabel}>Status:</Paragraph>
                <Badge size={24} style={[styles.statusBadge, { backgroundColor: theme.colors.accent }]}>{status}</Badge>
              </View>
              <View style={styles.commandInfo}>
                <Paragraph style={styles.commandInfoLabel}>Total Amount:</Paragraph>
                <Paragraph style={styles.commandInfoValue}>${totalAmount.toFixed(2)}</Paragraph>
              </View>
            </Card.Content>
          </Card>

          <Title style={styles.sectionTitle}>Products</Title>
          {loading ? (
            <ActivityIndicator size="large" color={theme.colors.primary} />
          ) : (
            products.map(product => (
              <ProductCard 
                key={product.id_lignecommande} 
                product={product} 
                onEdit={editProduct} 
                onDelete={deleteProducts} 
              />
            ))
          )}

          <Button 
            mode="contained" 
            onPress={addProduct} 
            style={styles.addButton}
            icon={() => <Ionicons name="add" size={24} color="#fff" />}
          >
            Add Product
          </Button>
        {/*   <Button 
  mode="outlined" 
  onPress={handleCancel} 
  style={styles.cancelButton}
  icon={() => <Ionicons name="close" size={24} color="#ff4081" />}
>
  Cancel
</Button>*/} 

          <Portal>
          <EditProductModal
            visible={editModalVisible}
            product={editingProduct}
            onDismiss={() => setEditModalVisible(false)}
            onSave={saveEditedProduct}
            specialCategories={specialCategories}
          />
          </Portal>
          
          {showDatePicker && (
            <DateTimePicker
              value={commandDate}
              mode="date"
              display="default"
              onChange={onDateChange}
            />
          )}
        </Animated.View>
      </ScrollView>

      <FAB
        style={styles.fab}
        icon={() => <Ionicons name="checkmark" size={24} color="#fff" />}
        color={theme.colors.accent}
        label="Valider"
        onPress={() => { handlepress() }}
      />
    </PaperProvider>
  );
};

// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    padding: 16,
  },
  card: {
    backgroundColor: '#ffffff',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  divider: {
    marginVertical: 8,
  },
  commandInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 10,
  },
  commandInfoLabel: {
    fontWeight: 'bold',
  },
  commandInfoValue: {
    color: 'blue',
  },
  productCard: {
    flexDirection: 'row',
    padding: 16,
    marginVertical: 8,
    backgroundColor: '#fff',
    borderRadius: 8,
    elevation: 2,
  },
  productImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    marginRight: 16,
  },
  productDetails: {
    flex: 1,
  },
  productName: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  productPrice: {
    fontSize: 16,
    color: '#888',
  },
  productMetadata: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
  },
  badge: {
    marginRight: 8,
  },
  productCategory: {
    fontSize: 14,
    color: '#555',
  },
  productDescription: {
    fontSize: 14,
    color: '#666',
  },
  productActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    marginTop: 8,
  },
  modalContent: {
    padding: 20,
    backgroundColor: 'white',
    borderRadius: 8,
    marginHorizontal: 16,
    marginTop: 50,
  },
  input: {
    marginBottom: 12,
  },
  saveButton: {
    marginBottom: 12,
  },
  addButton: {
    marginVertical: 16,
    borderRadius: 5
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor:'#54a599'
  },
  errorText: {
    color: 'red',
    marginBottom: 16,
    fontSize: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginVertical: 16,
  },
  statusBadge: {
    padding: 0,
  },
  cancelButton: {
    marginVertical: 16,
    borderRadius: 5,
    borderColor: '#ff4081',
    borderWidth: 1,
  },
  
});

export default CommandScreen;

