"use client"

import { useState, useEffect } from "react"
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Image } from "react-native"
import { useNavigation, useRoute } from "@react-navigation/native"
import axios from "axios"
import { URL } from "@env"

// Item component
const Item = ({ id, name, price, quantity, img, tva, onAddButtonPress }) => (
  <View style={styles.productCard}>
    <View style={styles.imageContainer}>
      <Image
        source={{ uri: `${URL}/${img}` }}
        style={styles.productImage}
      />
      {quantity > 0 && quantity < 10 && (
        <View style={styles.almostDoneBar}>
          <Text style={styles.almostDoneText}>Almost done</Text>
        </View>
      )}
    </View>
    <Text style={styles.productName}>{name}</Text>
    {price && <Text style={styles.productPrice}>{price} MAD</Text>}
    {quantity <= 0 && <Text style={styles.outOfStock}>Out of Stock</Text>}
    {quantity > 0 && (
      <TouchableOpacity
        style={styles.addButton}
        onPress={() => onAddButtonPress({ id, name, price, quantity, img, tva })}
      >
        <Text style={styles.addButtonText}>+</Text>
      </TouchableOpacity>
    )}
  </View>
)

// Category component (final level)
const Category = ({ name, isSelected, onPress }) => (
  <TouchableOpacity style={[styles.categoryButton, isSelected && styles.selectedCategoryButton]} onPress={onPress}>
    <Text style={[styles.categoryText, isSelected && styles.selectedCategoryText]}>{name}</Text>
  </TouchableOpacity>
)

// SousCategory component (middle level)
const SousCategory = ({ name, isSelected, onPress }) => (
  <TouchableOpacity
    style={[styles.sousCategoryButton, isSelected && styles.sousSelectedCategoryButton]}
    onPress={onPress}
  >
    <Text style={[styles.sousCategoryText, isSelected && styles.sousSelectedCategoryText]}>{name}</Text>
  </TouchableOpacity>
)

// MainCategory component (top level)
const MainCategory = ({ name, isSelected, onPress }) => (
  <TouchableOpacity
    style={[styles.mainCategoryButton, isSelected && styles.mainSelectedCategoryButton]}
    onPress={onPress}
  >
    <Text style={[styles.mainCategoryText, isSelected && styles.mainSelectedCategoryText]}>{name}</Text>
  </TouchableOpacity>
)

// Main App component
export default function App() {
  const navigation = useNavigation()
  const route = useRoute()

  const { clientData } = route.params || {}

  const [mainCategories, setMainCategories] = useState([])
  const [sousCategories, setSousCategories] = useState([])
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])

  const [selectedMainCategory, setSelectedMainCategory] = useState(null)
  const [selectedSousCategory, setSelectedSousCategory] = useState(null)
  const [selectedCategory, setSelectedCategory] = useState(null)

  useEffect(() => {
    const fetchClientData = async () => {
      try {
        // Fetch all data
        const produitsResponse = await axios.post(
          `${URL}/phpfolderv2/getallproducts.php`,
          { responseType: "json" },
        )
        const categoriesResponse = await axios.post(
          `${URL}/phpfolderv2/getcategories.php`,
          { responseType: "json" },
        )
        const sousCategoriesResponse = await axios.post(
          `${URL}/phpfolderv2/getcategoriessous.php`,
          { responseType: "json" },
        )
        const mainCategoriesResponse = await axios.post(
          `${URL}/phpfolderv2/getcategoriesgrand.php`,
          { responseType: "json" },
        )

        console.log("Products:", produitsResponse.data)
        console.log("Categories:", categoriesResponse.data)
        console.log("Sous Categories:", sousCategoriesResponse.data)
        console.log("Main Categories:", mainCategoriesResponse.data)

        setProducts(produitsResponse.data)
        setCategories(categoriesResponse.data)
        setSousCategories(sousCategoriesResponse.data)
        setMainCategories(mainCategoriesResponse.data)

        // Set initial selections
        if (mainCategoriesResponse.data.length > 0) {
          const firstMainCategory = mainCategoriesResponse.data[0]
          setSelectedMainCategory(firstMainCategory)

          // Find first sous category for this main category
          const firstSousCategory = sousCategoriesResponse.data.find(
            (sous) => sous.id_grandcategorie === firstMainCategory.id_grandcategorie,
          )
          if (firstSousCategory) {
            setSelectedSousCategory(firstSousCategory)

            // Find first category for this sous category
            // FIXED: Use id_souscategorie to match with id_grandcategorie in categories table
            const firstCategory = categoriesResponse.data.find(
              (cat) => cat.id_grandcategorie === firstSousCategory.id_souscategorie,
            )
            if (firstCategory) {
              setSelectedCategory(firstCategory)
            }
          }
        }
      } catch (error) {
        console.error("Error fetching data:", error)
      }
    }

    fetchClientData()
  }, [clientData])

  const handleAddButtonPress = (product) => {
    console.log("Client Data:", clientData)
    console.log("Product Item:", product)
    console.log("cat",selectedCategory)
    console.log("maincat",selectedMainCategory)
    console.log("souscat",selectedSousCategory)
    navigation.navigate("PlaceCommand", {
      clientData,
      product,
      selectedMainCategory: selectedMainCategory?.nom_categorie,
      selectedSubCategory: selectedSousCategory?.nom_categorie,
      selectedCategory: selectedCategory?.nom_categorie,
    })
  }

  // Filter sous categories based on selected main category
  const filteredSousCategories = selectedMainCategory
    ? sousCategories.filter((sousCategory) => sousCategory.id_grandcategorie === selectedMainCategory.id_grandcategorie)
    : []

  // Filter categories based on selected sous category
  // FIXED: Use id_souscategorie to match with id_grandcategorie in categories table
  const filteredCategories = selectedSousCategory
    ? categories.filter((category) => category.id_grandcategorie === selectedSousCategory.id_souscategorie)
    : []

  // Filter products based on selected category
  const filteredData = selectedCategory
    ? products.filter((item) => item.id_categorie === selectedCategory.id_categorie)
    : []

  console.log("Selected Main Category:", selectedMainCategory)
  console.log("Selected Sous Category:", selectedSousCategory)
  console.log("Selected Category:", selectedCategory)
  console.log("Filtered Sous Categories:", filteredSousCategories)
  console.log("Filtered Categories:", filteredCategories)
  console.log("Filtered Products:", filteredData)

  return (
    <View style={styles.container}>
      <View style={styles.fixedCategoryContainer}>
        {/* Main Categories (Grand Categories) */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryContainer}>
          {mainCategories.map((category) => (
            <MainCategory
              key={category.id_grandcategorie}
              name={category.nom_categorie}
              isSelected={selectedMainCategory?.id_grandcategorie === category.id_grandcategorie}
              onPress={() => {
                setSelectedMainCategory(category)
                // Reset lower level selections
                const firstSousCategory = sousCategories.find(
                  (sous) => sous.id_grandcategorie === category.id_grandcategorie,
                )
                if (firstSousCategory) {
                  setSelectedSousCategory(firstSousCategory)
                  // FIXED: Use id_souscategorie to match with id_grandcategorie in categories table
                  const firstCategory = categories.find(
                    (cat) => cat.id_grandcategorie === firstSousCategory.id_souscategorie,
                  )
                  if (firstCategory) {
                    setSelectedCategory(firstCategory)
                  } else {
                    setSelectedCategory(null)
                  }
                } else {
                  setSelectedSousCategory(null)
                  setSelectedCategory(null)
                }
              }}
            />
          ))}
        </ScrollView>

        {/* Sous Categories */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryContainer}>
          {filteredSousCategories.map((sousCategory) => (
            <SousCategory
              key={sousCategory.id_souscategorie}
              name={sousCategory.nom_categorie}
              isSelected={selectedSousCategory?.id_souscategorie === sousCategory.id_souscategorie}
              onPress={() => {
                setSelectedSousCategory(sousCategory)
                // Reset category selection
                // FIXED: Use id_souscategorie to match with id_grandcategorie in categories table
                const firstCategory = categories.find((cat) => cat.id_grandcategorie === sousCategory.id_souscategorie)
                if (firstCategory) {
                  setSelectedCategory(firstCategory)
                } else {
                  setSelectedCategory(null)
                }
              }}
            />
          ))}
        </ScrollView>

        {/* Final Categories */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryContainer}>
          {filteredCategories.map((category) => (
            <Category
              key={category.id_categorie}
              name={category.nom_categorie}
              isSelected={selectedCategory?.id_categorie === category.id_categorie}
              onPress={() => setSelectedCategory(category)}
            />
          ))}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.itemContainer}>
        <View style={styles.productsGrid}>
          {filteredData.map((item) => (
            <Item
              key={item.id_produit}
              id={item.id_produit}
              name={item.libeller}
              price={item.prix_ht}
              quantity={item.quantiter_stock}
              img={item.image}
              tva={item.tva}
              onAddButtonPress={handleAddButtonPress}
            />
          ))}
        </View>
        {filteredData.length === 0 && (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>
              {selectedCategory
                ? "No products found for the selected category"
                : "Please select a category to view products"}
            </Text>
          </View>
        )}
      </ScrollView> 
    </View>
  )
}

// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  fixedCategoryContainer: {
    height: 150,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },
  categoryContainer: {
    paddingVertical: 5,
    paddingHorizontal: 5,
  },

  // Main Category Styles (Grand Categories)
  mainCategoryButton: {
    padding: 10,
    height: 40,
    marginHorizontal: 5,
  },
  mainSelectedCategoryButton: {
    borderBottomWidth: 3,
    borderBottomColor: "#FF6B35",
  },
  mainCategoryText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
  },
  mainSelectedCategoryText: {
    color: "#FF6B35",
  },

  // Sous Category Styles
  sousCategoryButton: {
    backgroundColor: "#e8f4fd",
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 15,
    marginHorizontal: 3,
    justifyContent: "center",
    height: 35,
  },
  sousSelectedCategoryButton: {
    backgroundColor: "#3B82F6",
  },
  sousCategoryText: {
    fontSize: 14,
    color: "#3B82F6",
    fontWeight: "500",
  },
  sousSelectedCategoryText: {
    color: "#fff",
    fontWeight: "600",
  },

  // Final Category Styles
  categoryButton: {
    backgroundColor: "#f0f0f0",
    borderRadius: 15,
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginHorizontal: 3,
    justifyContent: "center",
    height: 30,
  },
  selectedCategoryButton: {
    backgroundColor: "#10B981",
  },
  categoryText: {
    fontSize: 13,
    color: "#333",
  },
  selectedCategoryText: {
    color: "#fff",
    fontWeight: "500",
  },

  itemContainer: {
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  productsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  productCard: {
    width: "48%",
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 8,
    padding: 10,
  },
  imageContainer: {
    position: "relative",
  },
  productImage: {
    width: "100%",
    height: 150,
    resizeMode: "contain",
  },
  almostDoneBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(250, 128, 114, 0.7)",
    paddingVertical: 5,
  },
  almostDoneText: {
    color: "white",
    textAlign: "center",
    fontWeight: "bold",
  },
  productName: {
    fontSize: 14,
    marginTop: 5,
  },
  productPrice: {
    fontSize: 16,
    fontWeight: "bold",
    marginTop: 5,
  },
  outOfStock: {
    fontSize: 14,
    color: "red",
    marginTop: 5,
  },
  addButton: {
    position: "absolute",
    right: 5,
    bottom: 5,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#5000ca",
    justifyContent: "center",
    alignItems: "center",
  },
  addButtonText: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "bold",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 50,
  },
  emptyText: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
  },
  debugContainer: {
    backgroundColor: "#f8f9fa",
    padding: 10,
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
  },
  debugText: {
    fontSize: 12,
    color: "#666",
    textAlign: "center",
  },
})
