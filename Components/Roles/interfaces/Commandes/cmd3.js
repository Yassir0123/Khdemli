import React, { useState, useEffect } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, ScrollView, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { updateProduct, AddProductToCommand, deleteProduct } from './FunctionsCRUD';
import { Picker } from '@react-native-picker/picker';
import { URL } from '@env';
const PlaceCommand = ({ route }) => {
  const [quantity, setQuantity] = useState(1);
  const [carton, setCarton] = useState(1);
  const [isCarton, setIsCarton] = useState(0);
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const navigation = useNavigation();
  const { clientData, product, selectedMainCategory, selectedSubCategory,selectedCategory } = route.params;

  useEffect(() => {
    const fetchClientData = async () => {
      try {
        console.log('clientData: ', clientData);
        console.log('product: ', product);
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };

    fetchClientData();
  }, [clientData, product]);

  const addItemToCart = () => {
    const totalQuantity = isCarton ? carton * quantity : quantity;

    if (totalQuantity > product.quantity) {
      setError('The quantity you specified has surpassed the stock quantity');
      return;
    }

    if (['fruit', 'legume', 'poissonerie', 'charcuterie', 'Laitiers', 'epice'].includes(selectedMainCategory)) {
      if (quantity < 1 || quantity > 20000) {
        setError('Please enter a quantity between 1 and 20000');
        return;
      }
    }

    const addedProduct = {
      idProduct: product.id,
      quantiter: quantity,
      category: selectedCategory,
      tva: product.tva,
      libeller: product.name,
      idcmd: clientData.idcmdcount,
      price: product.price,
      carton: isCarton ? carton : 0,
      iscarton: isCarton,
    };
    console.log('##################');
    console.log(addedProduct);

    AddProductToCommand(addedProduct);
    clientData.action = 1;
    navigation.navigate('Commanded', { clientData });
  };

  const renderQuantityInput = () => {
    if (['fruit', 'legume', 'poissonerie', 'charcuterie', 'Laitiers', 'epice'].includes(selectedMainCategory)) {
      return (
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.quantityInput}
            keyboardType="numeric"
            value={quantity.toString()}
            onChangeText={(text) => setQuantity(parseInt(text) || 0)}
          />
        </View>
      );
    } else {
      return (
        <View>
          <Picker
            selectedValue={isCarton}
            style={styles.picker}
            onValueChange={(itemValue) => setIsCarton(itemValue)}
          >
            <Picker.Item label="Unité" value={0} />
            <Picker.Item label="Carton" value={1} />
          </Picker>
          {isCarton === 1 && (
            <TextInput
              style={styles.quantityInput}
              keyboardType="numeric"
              value={carton.toString()}
              onChangeText={(text) => setCarton(parseInt(text) || 1)}
              placeholder="Number of cartons"
            />
          )}
          <View style={styles.quantityContainer}>
            <TouchableOpacity onPress={() => setQuantity(Math.max(1, quantity - 1))} style={styles.quantityButton}>
              <Ionicons name="remove" size={24} color="black" />
            </TouchableOpacity>
            <Text style={styles.quantityText}>{quantity}</Text>
            <TouchableOpacity onPress={() => setQuantity(quantity + 1)} style={styles.quantityButton}>
              <Ionicons name="add" size={24} color="black" />
            </TouchableOpacity>
          </View>
        </View>
      );
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.card}>
        <Image
          source={{ uri: `${URL}/${product.img}` }}
          style={styles.image}
        />
        <Text style={styles.title}>{product.name} - Each</Text>
        <Text style={styles.price}>${product.price} /lb</Text>
        <View style={styles.tags}>
          <Text style={styles.tag}>{selectedMainCategory}</Text>
          <Text style={styles.tag}>{selectedCategory}</Text>
        </View>
        <View style={styles.preferenceContainer}>
          <Text style={styles.preferenceTitle}>Details</Text>
          <Text style={styles.preferenceText}>Choose your quantity</Text>
        </View>
        {renderQuantityInput()}
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        <TouchableOpacity onPress={addItemToCart} style={styles.addButton}>
          <Text style={styles.addButtonText}>Add to Cart</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 16,
    alignItems: 'center',
  },
  image: {
    width: 100,
    height: 100,
    borderRadius: 50,
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  price: {
    fontSize: 16,
    marginBottom: 8,
  },
  tags: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  tag: {
    backgroundColor: '#f0f0f0',
    borderRadius: 10,
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginHorizontal: 4,
  },
  preferenceContainer: {
    width: '100%',
    marginBottom: 16,
  },
  preferenceTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  preferenceText: {
    fontSize: 14,
    color: '#888',
  },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  quantityButton: {
    padding: 8,
  },
  quantityText: {
    fontSize: 18,
    marginHorizontal: 16,
  },
  inputContainer: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 16,
  },
  quantityInput: {
    width: '50%',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 5,
    padding: 8,
    textAlign: 'center',
  },
  addButton: {
    backgroundColor: '#00b14f',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  addButtonText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: 'bold',
  },
  errorText: {
    color: 'red',
    marginBottom: 16,
    fontSize: 14,
  },
});

export default PlaceCommand;
