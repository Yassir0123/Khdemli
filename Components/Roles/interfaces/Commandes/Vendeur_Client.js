import React, { useState, useEffect, useRef } from "react";
import { 
  SafeAreaView, 
  StyleSheet, 
  Text, 
  View, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  Modal,
  Dimensions,
  ActivityIndicator,
  Alert,
  Platform,
  FlatList,
  Image
} from "react-native";
import DateTimePickerModal from "react-native-modal-datetime-picker";
import { format } from "date-fns";
import { AntDesign, Ionicons, MaterialIcons, FontAwesome, Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { URL } from '@env';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import * as Location from 'expo-location';

const { width, height } = Dimensions.get('window');

// Transportation modes with correct icons
const TRANSPORT_MODES = [
  { id: 'driving', label: 'Car', icon: 'car' },
  { id: 'walking', label: 'Walking', icon: 'user' },
  { id: 'cycling', label: 'Motorcycle', icon: 'motorcycle' }
];

const Vendeur_Client = () => {
  const navigation = useNavigation();
  const mapRef = useRef(null);
  const searchInputRef = useRef(null);

  const [date, setDate] = useState("");
  const [isDatePickerVisible, setDatePickerVisibility] = useState(false);
  const [cin, setCIN] = useState("");
  const [nom, setNom] = useState("");
  const [prenom, setPrenom] = useState("");
  const [adresse, setAdresse] = useState("");
  const [localisation, setLocalisation] = useState("");
  const [data, setData] = useState([]);
  const [telephone, setTelephone] = useState("");
  
  // Map related states
  const [mapModalVisible, setMapModalVisible] = useState(false);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationPermission, setLocationPermission] = useState(null);
  
  // Search related states
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  
  // Navigation related states
  const [showNavigation, setShowNavigation] = useState(false);
  const [routeCoordinates, setRouteCoordinates] = useState([]);
  const [routeDistance, setRouteDistance] = useState(null);
  const [routeDuration, setRouteDuration] = useState(null);
  const [selectedTransportMode, setSelectedTransportMode] = useState('driving');
  const [isRoutingLoading, setIsRoutingLoading] = useState(false);
  const [selectedAddress, setSelectedAddress] = useState(''); // New state to store the selected address

  useEffect(() => {
    const today = new Date();
    const formattedDate = format(today, "dd-MM-yyyy");
    setDate(formattedDate);
    
    // Request location permissions when component mounts
    requestLocationPermission();
  }, []);

  // This effect ensures the map is properly initialized when the modal opens
  useEffect(() => {
    if (mapModalVisible && currentLocation && mapRef.current) {
      setTimeout(() => {
        mapRef.current.animateToRegion({
          latitude: currentLocation.latitude,
          longitude: currentLocation.longitude,
          latitudeDelta: 0.005,
          longitudeDelta: 0.005,
        }, 500);
      }, 300);
    }
  }, [mapModalVisible, currentLocation]);

  const requestLocationPermission = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setLocationPermission(status === 'granted');
      
      if (status === 'granted') {
        getCurrentLocation();
      } else {
        Alert.alert(
          "Location Permission Denied",
          "Please enable location permissions to use the map features."
        );
      }
    } catch (error) {
      console.error('Error requesting location permission:', error);
      setLocationPermission(false);
    }
  };

  const getCurrentLocation = async () => {
    try {
      setLocationLoading(true);
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      
      const { latitude, longitude } = location.coords;
      
      // Set current location with proper delta values
      const newCurrentLocation = {
        latitude,
        longitude,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      };
      
      setCurrentLocation(newCurrentLocation);
      
      // If no location is selected yet, set the current location as selected
      if (!selectedLocation) {
        setSelectedLocation({
          latitude,
          longitude,
        });
        
        // Get address for the current location
        const address = await getAddressFromCoordinates(latitude, longitude);
        setSelectedAddress(address);
      }
      
      // Animate map to current location if map is ready
      if (mapRef.current) {
        setTimeout(() => {
          mapRef.current.animateToRegion(newCurrentLocation, 1000);
        }, 100);
      }
    } catch (error) {
      console.error('Error getting current location:', error);
      Alert.alert(
        "Location Error",
        "Unable to get your current location. Please check your device settings."
      );
    } finally {
      setLocationLoading(false);
    }
  };

  const getAddressFromCoordinates = async (latitude, longitude) => {
    try {
      const response = await Location.reverseGeocodeAsync({
        latitude,
        longitude
      });
      
      if (response.length > 0) {
        const address = response[0];
        const formattedAddress = [
          address.street,
          address.city,
          address.region,
          address.country
        ].filter(Boolean).join(', ');
        
        return formattedAddress;
      }
      return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
    } catch (error) {
      console.error('Error getting address:', error);
      return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
    }
  };

  const handleMapPress = async (event) => {
    if (showNavigation) return; // Disable map press during navigation mode
    
    const { coordinate } = event.nativeEvent;
    setSelectedLocation(coordinate);
    
    // Get and update the address for the selected location
    const address = await getAddressFromCoordinates(coordinate.latitude, coordinate.longitude);
    setSelectedAddress(address);
    
    // Clear any existing routes when selecting a new location
    setRouteCoordinates([]);
    setRouteDistance(null);
    setRouteDuration(null);
    
    // Animate map to the selected location
    mapRef.current?.animateToRegion({
      ...coordinate,
      latitudeDelta: 0.005,
      longitudeDelta: 0.005,
    }, 300);
  };

  const confirmLocationSelection = async () => {
    if (selectedLocation) {
      const { latitude, longitude } = selectedLocation;
      const formattedLocation = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
      
      try {
        // Always update the address when confirming location
        setLocalisation(formattedLocation);
        
        // If address field is empty or we have a selected address, suggest using it
        if (!adresse || selectedAddress) {
          Alert.alert(
            "Use Address?",
            `Would you like to use "${selectedAddress}" as the address?`,
            [
              { text: "No", style: "cancel" },
              { text: "Yes", onPress: () => setAdresse(selectedAddress) }
            ]
          );
        }
      } catch (error) {
        console.error('Error in location confirmation:', error);
        setLocalisation(formattedLocation);
      }
      
      setMapModalVisible(false);
      
      // Reset navigation state
      setShowNavigation(false);
      setRouteCoordinates([]);
      setRouteDistance(null);
      setRouteDuration(null);
    } else {
      Alert.alert("Please select a location on the map");
    }
  };

  // Search for places using OpenStreetMap's Nominatim API (free)
  const searchPlaces = async () => {
    if (!searchQuery.trim()) return;
    
    try {
      setIsSearching(true);
      
      // Using Nominatim API (OpenStreetMap) - free but has usage limits
      const response = await axios.get(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=5`,
        {
          headers: {
            'User-Agent': 'YourAppName' // Required by Nominatim's usage policy
          }
        }
      );
      
      const results = response.data.map(item => ({
        id: item.place_id,
        name: item.display_name,
        latitude: parseFloat(item.lat),
        longitude: parseFloat(item.lon)
      }));
      
      setSearchResults(results);
    } catch (error) {
      console.error('Error searching places:', error);
      Alert.alert("Search Error", "Failed to search for places. Please try again.");
    } finally {
      setIsSearching(false);
    }
  };

  const selectSearchResult = async (result) => {
    const { latitude, longitude, name } = result;
    
    // Set the selected location
    setSelectedLocation({ latitude, longitude });
    
    // Update the selected address
    setSelectedAddress(name);
    
    // Clear search
    setSearchQuery('');
    setSearchResults([]);
    
    // Animate map to the selected location
    mapRef.current?.animateToRegion({
      latitude,
      longitude,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    }, 1000);
    
    // Clear any existing routes
    setRouteCoordinates([]);
    setRouteDistance(null);
    setRouteDuration(null);
  };

  // Get route between current location and selected location using OSRM (free)
  const getRoute = async () => {
    if (!currentLocation || !selectedLocation) {
      Alert.alert("Error", "Both current and destination locations are required");
      return;
    }
    
    try {
      setIsRoutingLoading(true);
      setShowNavigation(true);
      
      // Convert transport mode to OSRM profile
      let profile = 'car';
      if (selectedTransportMode === 'walking') profile = 'foot';
      if (selectedTransportMode === 'cycling') profile = 'bike';
      
      // Using OSRM API (free)
      const response = await axios.get(
        `https://router.project-osrm.org/route/v1/${profile}/` +
        `${currentLocation.longitude},${currentLocation.latitude};` +
        `${selectedLocation.longitude},${selectedLocation.latitude}` +
        `?overview=full&geometries=geojson`
      );
      
      if (response.data.routes && response.data.routes.length > 0) {
        const route = response.data.routes[0];
        
        // Extract route coordinates
        const coordinates = route.geometry.coordinates.map(coord => ({
          latitude: coord[1],
          longitude: coord[0]
        }));
        
        // Extract distance and duration
        const distance = (route.distance / 1000).toFixed(2); // km
        const duration = Math.round(route.duration / 60); // minutes
        
        setRouteCoordinates(coordinates);
        setRouteDistance(distance);
        setRouteDuration(duration);
        
        // Fit map to show the entire route
        if (mapRef.current && coordinates.length > 0) {
          setTimeout(() => {
            mapRef.current.fitToCoordinates(coordinates, {
              edgePadding: { top: 100, right: 50, bottom: 150, left: 50 },
              animated: true
            });
          }, 500);
        }
      } else {
        Alert.alert("Route Error", "No route found between these locations");
      }
    } catch (error) {
      console.error('Error getting route:', error);
      Alert.alert("Navigation Error", "Failed to get route. Please try again.");
    } finally {
      setIsRoutingLoading(false);
    }
  };

  const exitNavigationMode = () => {
    setShowNavigation(false);
    setRouteCoordinates([]);
    setRouteDistance(null);
    setRouteDuration(null);
    
    // Reset map view to selected location
    if (selectedLocation) {
      mapRef.current?.animateToRegion({
        ...selectedLocation,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      }, 300);
    }
  };

  const saveUserData = async (id, email, idc) => {
    try {
      await AsyncStorage.setItem('userId', id.toString());
      await AsyncStorage.setItem('email', email);
      await AsyncStorage.setItem('idclient', idc.toString());
      console.log('User data saved successfully!');
    } catch (error) {
      console.error('Error saving user data:', error);
    }
  };

  const showDatePicker = () => {
    setDatePickerVisibility(true);
  };

  const hideDatePicker = () => {
    setDatePickerVisibility(false);
  };

  const handleConfirm = (selectedDate) => {
    const formattedDate = format(selectedDate, "yyyy-MM-dd");
    setDate(formattedDate);
    hideDatePicker();
  };

  const Navigate = async () => {
    // Validate form fields
    if (!cin || !nom || !prenom || !adresse || !localisation || !telephone) {
      Alert.alert("Missing Information", "Please fill in all fields");
      return;
    }
    
    try {
      const userId = await AsyncStorage.getItem('userId');
      const email = await AsyncStorage.getItem('email');

      if (userId !== null && email !== null) {
        const requestData = {
          userId: userId,
          email: email,
          cin: cin,
          adresse: adresse,
          localisation: localisation,
          nom: nom,
          prenom: prenom,
          date: date,
          telclient: telephone,
        };

        const response = await axios.post(
          `${URL}/phpfolderv2/addclient.php`,
          JSON.stringify(requestData),
          {
            headers: {
              'Content-Type': 'application/json',
            },
          }
        );

        const userDataWithAction = { ...response.data.userData[0], action: 0, modify: 0 };

        console.log(userDataWithAction);
        setData(userDataWithAction);
        navigation.navigate('Commanded', { clientData: userDataWithAction });
      } else {
        console.log('User data not found.');
      }
    } catch (error) {
      console.error('Error retrieving user data:', error);
      Alert.alert("Error", "Failed to save client information. Please try again.");
    }
  };

  const renderSearchResults = () => (
    <View style={styles.searchResultsContainer}>
      {isSearching ? (
        <ActivityIndicator size="small" color="#ff3b30" style={styles.searchingIndicator} />
      ) : (
        <FlatList
          data={searchResults}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <TouchableOpacity 
              style={styles.searchResultItem}
              onPress={() => selectSearchResult(item)}
            >
              <Ionicons name="location-outline" size={20} color="#666" />
              <Text style={styles.searchResultText} numberOfLines={2}>{item.name}</Text>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            searchQuery.length > 0 ? (
              <Text style={styles.noResultsText}>No results found</Text>
            ) : null
          }
        />
      )}
    </View>
  );

  const renderTransportModes = () => (
    <View style={styles.transportModesContainer}>
      {TRANSPORT_MODES.map((mode) => (
        <TouchableOpacity
          key={mode.id}
          style={[
            styles.transportModeButton,
            selectedTransportMode === mode.id && styles.selectedTransportMode
          ]}
          onPress={() => {
            // Only update if the mode is different
            if (selectedTransportMode !== mode.id) {
              setSelectedTransportMode(mode.id);
              // Clear existing route data to force recalculation
              setRouteCoordinates([]);
              setRouteDistance(null);
              setRouteDuration(null);
              
              // Recalculate route with new transport mode if in navigation mode
              if (showNavigation) {
                getRoute();
              }
            }
          }}
        >
          <FontAwesome 
            name={mode.icon} 
            size={20} 
            color={selectedTransportMode === mode.id ? '#fff' : '#666'} 
          />
          <Text 
            style={[
              styles.transportModeText,
              selectedTransportMode === mode.id && styles.selectedTransportModeText
            ]}
          >
            {mode.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderNavigationInfo = () => (
    <View style={styles.navigationInfoContainer}>
      <View style={styles.navigationHeader}>
        <Text style={styles.navigationTitle}>Navigation</Text>
        <TouchableOpacity 
          style={styles.closeNavigationButton}
          onPress={exitNavigationMode}
        >
          <Ionicons name="close" size={24} color="#ff3b30" />
        </TouchableOpacity>
      </View>
      
      <View style={styles.navigationDetails}>
        <View style={styles.navigationDetail}>
          <Ionicons name="time-outline" size={20} color="#666" />
          <Text style={styles.navigationDetailText}>
            {routeDuration ? `${routeDuration} min` : 'Calculating...'}
          </Text>
        </View>
        
        <View style={styles.navigationDetail}>
          <Ionicons name="map-outline" size={20} color="#666" />
          <Text style={styles.navigationDetailText}>
            {routeDistance ? `${routeDistance} km` : 'Calculating...'}
          </Text>
        </View>
      </View>
    </View>
  );

  const renderMapModal = () => (
    <Modal
      animationType="slide"
      transparent={false}
      visible={mapModalVisible}
      onRequestClose={() => setMapModalVisible(false)}
    >
      <SafeAreaView style={styles.mapModalContainer}>
        <View style={styles.mapHeader}>
          <TouchableOpacity 
            style={styles.mapBackButton} 
            onPress={() => {
              setMapModalVisible(false);
              setShowNavigation(false);
              setRouteCoordinates([]);
            }}
          >
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          
          <View style={styles.searchBarContainer}>
            <TextInput
              ref={searchInputRef}
              style={styles.searchInput}
              placeholder="Search for a place..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={searchPlaces}
              returnKeyType="search"
            />
            {searchQuery.length > 0 ? (
              <TouchableOpacity 
                style={styles.clearSearchButton}
                onPress={() => {
                  setSearchQuery('');
                  setSearchResults([]);
                }}
              >
                <Ionicons name="close-circle" size={20} color="#666" />
              </TouchableOpacity>
            ) : (
              <Ionicons name="search" size={20} color="#666" style={styles.searchIcon} />
            )}
          </View>
          
          <TouchableOpacity 
            style={styles.mapActionButton} 
            onPress={getCurrentLocation}
          >
            <MaterialIcons name="my-location" size={24} color="#000" />
          </TouchableOpacity>
        </View>
        
        {searchResults.length > 0 && renderSearchResults()}
        
        {locationLoading ? (
          <View style={styles.mapLoadingContainer}>
            <ActivityIndicator size="large" color="#ff3b30" />
            <Text style={styles.mapLoadingText}>Getting location...</Text>
          </View>
        ) : (
          <View style={styles.mapContainer}>
            {currentLocation && (
              <MapView
                ref={mapRef}
                style={styles.map}
                provider={PROVIDER_GOOGLE}
                initialRegion={currentLocation}
                onPress={handleMapPress}
                showsUserLocation={true}
                showsMyLocationButton={false}
                showsCompass={true}
                rotateEnabled={true}
                zoomEnabled={true}
                loadingEnabled={true}
              >
                {/* Current location marker */}
                {currentLocation && (
                  <Marker
                    coordinate={{
                      latitude: currentLocation.latitude,
                      longitude: currentLocation.longitude
                    }}
                    pinColor="#4285F4"
                    title="My Location"
                  >
                    <View style={styles.currentLocationMarker}>
                      <View style={styles.currentLocationDot} />
                    </View>
                  </Marker>
                )}
                
                {/* Selected location marker */}
                {selectedLocation && (
                  <Marker
                    coordinate={selectedLocation}
                    pinColor="#ff3b30"
                    draggable
                    onDragEnd={async (e) => {
                      const newCoordinate = e.nativeEvent.coordinate;
                      setSelectedLocation(newCoordinate);
                      
                      // Update address when marker is dragged
                      const address = await getAddressFromCoordinates(
                        newCoordinate.latitude, 
                        newCoordinate.longitude
                      );
                      setSelectedAddress(address);
                      
                      // Clear route data when marker is moved
                      setRouteCoordinates([]);
                      setRouteDistance(null);
                      setRouteDuration(null);
                    }}
                  >
                    <View style={styles.destinationMarker}>
                      <Ionicons name="location" size={30} color="#ff3b30" />
                    </View>
                  </Marker>
                )}
                
                {/* Route line */}
                {routeCoordinates.length > 0 && (
                  <Polyline
                    coordinates={routeCoordinates}
                    strokeWidth={5}
                    strokeColor="#4285F4"
                    lineDashPattern={[0]}
                  />
                )}
              </MapView>
            )}
            
            {/* Transport mode selector */}
            {selectedLocation && currentLocation && !showNavigation && (
              <View style={styles.mapActionsContainer}>
                {renderTransportModes()}
                
                <TouchableOpacity 
                  style={styles.startNavigationButton}
                  onPress={getRoute}
                  disabled={isRoutingLoading}
                >
                  {isRoutingLoading ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <>
                      <Ionicons name="navigate" size={20} color="#fff" />
                      <Text style={styles.startNavigationButtonText}>Start Navigation</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            )}
            
            {/* Navigation info panel */}
            {showNavigation && routeCoordinates.length > 0 && renderNavigationInfo()}
            
            {/* Confirm location button */}
            <TouchableOpacity 
              style={styles.confirmLocationButton}
              onPress={confirmLocationSelection}
            >
              <Text style={styles.confirmLocationButtonText}>Confirm Location</Text>
            </TouchableOpacity>
            
            {/* Current location button */}
            <TouchableOpacity 
              style={styles.currentLocationButton}
              onPress={getCurrentLocation}
            >
              <MaterialIcons name="my-location" size={24} color="#000" />
            </TouchableOpacity>
          </View>
        )}
      </SafeAreaView>
    </Modal>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.formContainer}>
          <TextInput
            style={styles.input}
            placeholder="CIN"
            value={cin}
            onChangeText={setCIN}
          />
          <TextInput
            style={styles.input}
            placeholder="First Name"
            value={nom}
            onChangeText={setNom}
          />
          <TextInput
            style={styles.input}
            placeholder="Second Name"
            value={prenom}
            onChangeText={setPrenom}
          />
          <TextInput
            style={styles.input}
            placeholder="Adress"
            value={adresse}
            onChangeText={setAdresse}
          />
          
          {/* Location field with map button */}
          <View style={styles.locationContainer}>
            <TextInput
              style={styles.locationInput}
              placeholder="Localization"
              value={localisation}
              onChangeText={setLocalisation}
              editable={true}
            />
            <TouchableOpacity
              style={styles.mapButton}
              onPress={() => {
                setMapModalVisible(true);
                // Ensure we have current location when opening the map
                if (!currentLocation) {
                  getCurrentLocation();
                }
              }}
            >
              <Ionicons name="location" size={24} color="#ff3b30" />
            </TouchableOpacity>
          </View>
          
          <TextInput
            style={styles.input}
            placeholder="Phone Number"
            value={telephone}
            onChangeText={setTelephone}
            keyboardType="phone-pad"
          />
          
          <Text style={styles.label}>Entry_Date</Text>
          <View style={styles.dateContainer}>
            <TextInput
              style={styles.dateInput}
              placeholder="YYYY-MM-DD"
              value={date}
              editable={false}
            />
            <TouchableOpacity
              onPress={showDatePicker}
              style={styles.dateButton}
              activeOpacity={0.8}
            >
              <AntDesign name="calendar" size={24} color="#ff3b30" />
            </TouchableOpacity>
          </View>

          <DateTimePickerModal
            isVisible={isDatePickerVisible}
            mode="date"
            onConfirm={handleConfirm}
            onCancel={hideDatePicker}
          />

          <View style={styles.buttonContainer}>
            <TouchableOpacity style={styles.prevButton} onPress={() => navigation.goBack()}>
              <Text style={styles.prevButtonText}>Prev</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.nextButton} onPress={Navigate}>
              <Text style={styles.nextButtonText}>Valider</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
      
      {renderMapModal()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0f2f5',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  formContainer: {
    backgroundColor: 'white',
    borderRadius: 30,
    margin: 20,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  input: {
    borderBottomWidth: 1,
    borderColor: '#e0e0e0',
    paddingVertical: 10,
    marginBottom: 20,
    fontSize: 16,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  locationInput: {
    flex: 1,
    borderBottomWidth: 1,
    borderColor: '#e0e0e0',
    paddingVertical: 10,
    fontSize: 16,
  },
  mapButton: {
    marginLeft: 10,
    padding: 5,
  },
  label: {
    color: '#666',
    marginBottom: 5,
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  dateInput: {
    borderBottomWidth: 1,
    borderColor: '#e0e0e0',
    flex: 1,
    textAlign: 'center',
    paddingVertical: 10,
    fontSize: 16,
  },
  dateButton: {
    marginLeft: 10,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  prevButton: {
    borderWidth: 1,
    borderColor: '#ff3b30',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 25,
  },
  prevButtonText: {
    color: '#ff3b30',
    fontSize: 16,
  },
  nextButton: {
    backgroundColor: '#ff3b30',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 25,
  },
  nextButtonText: {
    color: 'white',
    fontSize: 16,
  },
  
  // Map modal styles
  mapModalContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  mapHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    backgroundColor: '#fff',
    zIndex: 10,
  },
  mapBackButton: {
    padding: 5,
  },
  searchBarContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 20,
    paddingHorizontal: 10,
    marginHorizontal: 10,
    height: 40,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 8,
    paddingHorizontal: 5,
  },
  searchIcon: {
    marginLeft: 5,
  },
  clearSearchButton: {
    padding: 5,
  },
  mapActionButton: {
    padding: 5,
  },
  searchResultsContainer: {
    backgroundColor: '#fff',
    maxHeight: 200,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    zIndex: 5,
  },
  searchingIndicator: {
    padding: 10,
  },
  searchResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  searchResultText: {
    marginLeft: 10,
    fontSize: 14,
    color: '#333',
    flex: 1,
  },
  noResultsText: {
    padding: 15,
    textAlign: 'center',
    color: '#666',
  },
  mapContainer: {
    flex: 1,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  mapLoadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapLoadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  currentLocationMarker: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(66, 133, 244, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#fff',
  },
  currentLocationDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#4285F4',
  },
  destinationMarker: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapActionsContainer: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 10,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    zIndex: 2,
  },
  transportModesContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 10,
  },
  transportModeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: '#f5f5f5',
  },
  selectedTransportMode: {
    backgroundColor: '#ff3b30',
  },
  transportModeText: {
    marginLeft: 5,
    fontSize: 14,
    color: '#666',
  },
  selectedTransportModeText: {
    color: '#fff',
  },
  startNavigationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ff3b30',
    paddingVertical: 10,
    borderRadius: 20,
  },
  startNavigationButtonText: {
    color: '#fff',
    marginLeft: 5,
    fontWeight: 'bold',
  },
  navigationInfoContainer: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    zIndex: 2,
  },
  navigationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  navigationTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  closeNavigationButton: {
    padding: 5,
  },
  navigationDetails: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  navigationDetail: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  navigationDetailText: {
    marginLeft: 5,
    fontSize: 16,
    color: '#333',
  },
  confirmLocationButton: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: '#ff3b30',
    padding: 15,
    borderRadius: 25,
    alignItems: 'center',
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    zIndex: 2,
  },
  confirmLocationButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  currentLocationButton: {
    position: 'absolute',
    bottom: 90,
    right: 20,
    backgroundColor: '#fff',
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,  
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    zIndex: 2,
  },
});

export default Vendeur_Client;