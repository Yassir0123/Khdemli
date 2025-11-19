import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Modal, 
  TextInput, 
  Alert, 
  SafeAreaView,
  StatusBar,
  ActivityIndicator,
  Image,
  FlatList,
  Dimensions,
  Platform
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { URL } from '@env';
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');

// Avatar component
const Avatar = ({ letter, color }) => (
  <View style={[styles.avatar, { backgroundColor: color }]}>
    <Text style={styles.avatarText}>{letter}</Text>
  </View>
);

// Status badge component
const StatusBadge = ({ status }) => {
  let color, text;
  
  switch(status) {
    case 'validated':
      color = '#4ade80';
      text = 'Validated';
      break;
    case 'ongoing':
      color = '#fb923c';
      text = 'Ongoing';
      break;
    default:
      color = '#f87171';
      text = 'Pending';
  }
  
  return (
    <View style={[styles.badge, { backgroundColor: color }]}>
      <Text style={styles.badgeText}>{text}</Text>
    </View>
  );
};

// Custom picker component to handle platform differences
const CustomPicker = ({ selectedValue, onValueChange, items, placeholder }) => {
  const [showPicker, setShowPicker] = useState(false);
  
  // For iOS, we'll use a button that shows a modal with the picker
  if (Platform.OS === 'ios') {
    return (
      <>
        <TouchableOpacity 
          style={styles.pickerButton}
          onPress={() => setShowPicker(true)}
        >
          <Text style={styles.pickerButtonText}>
            {selectedValue ? 
              items.find(item => item.value === selectedValue)?.label || placeholder : 
              placeholder}
          </Text>
        </TouchableOpacity>
        
        <Modal
          visible={showPicker}
          transparent={true}
          animationType="slide"
        >
          <View style={styles.pickerModalContainer}>
            <View style={styles.pickerModalContent}>
              <View style={styles.pickerModalHeader}>
                <TouchableOpacity onPress={() => setShowPicker(false)}>
                  <Text style={styles.pickerModalCancel}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setShowPicker(false)}>
                  <Text style={styles.pickerModalDone}>Done</Text>
                </TouchableOpacity>
              </View>
              
              <Picker
                selectedValue={selectedValue}
                onValueChange={(itemValue) => {
                  onValueChange(itemValue);
                }}
                itemStyle={{ color: '#111827' }}
              >
                <Picker.Item label={placeholder} value="" />
                {items.map((item) => (
                  <Picker.Item 
                    key={item.value} 
                    label={item.label} 
                    value={item.value} 
                  />
                ))}
              </Picker>
            </View>
          </View>
        </Modal>
      </>
    );
  }
  
  // For Android, we'll use the native picker with a dark theme
  return (
    <View style={styles.pickerContainer}>
      <Picker
        selectedValue={selectedValue}
        onValueChange={onValueChange}
        style={styles.picker}
        dropdownIconColor="#fff"
        mode="dropdown"
      >
        <Picker.Item label={placeholder} value="" color="#111827" />
        {items.map((item) => (
          <Picker.Item 
            key={item.value} 
            label={item.label} 
            value={item.value} 
            color="#111827" 
          />
        ))}
      </Picker>
    </View>
  );
};

const VosPlanning = () => {
  // State variables
  const [loading, setLoading] = useState(true);
  const [visits, setVisits] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [filteredVisits, setFilteredVisits] = useState([]);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [clients, setClients] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [selectedClient, setSelectedClient] = useState('');
  const [selectedVendor, setSelectedVendor] = useState('');
  const [visitDate, setVisitDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [location, setLocation] = useState('');
  const [telephone, setTelephone] = useState('');
  const [editingVisit, setEditingVisit] = useState(null);
  const [isVendeur, setIsVendeur] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [userName, setUserName] = useState('');
  const [todayVisits, setTodayVisits] = useState([]);
  const [upcomingVisits, setUpcomingVisits] = useState([]);

  // Check user role
  useEffect(() => {
    const checkUserRole = async () => {
      const email = await AsyncStorage.getItem('email');
      const fullName = await AsyncStorage.getItem('fullname') || 'User';
      setUserName(fullName);
      setIsVendeur(email?.endsWith('@vendeur.com') || false);
    };
    checkUserRole();
  }, []);

  // Date formatting functions
  const formatDateForSQL = (date) => {
    return date.toISOString().split('T')[0];
  };

  const formatDateForDisplay = (date) => {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return date.toLocaleDateString(undefined, options);
  };

  const formatTimeForDisplay = (date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Fetch visits data
  const fetchVisits = async () => {
    setLoading(true);
    try {
      const userId = await AsyncStorage.getItem('userId');
      const email = await AsyncStorage.getItem('email');

      const response = await axios.post(
        `${URL}/phpfolderv2/getvisite.php`,
        { userId, email },
        { responseType: 'json' }
      );
      
      const visitsData = response.data.userData || [];
      setVisits(visitsData);
      
      // Separate today's visits and upcoming visits
      const today = formatDateForSQL(new Date());
      const todayVisits = visitsData.filter(visit => visit.date_visite === today);
      const upcoming = visitsData.filter(visit => visit.date_visite > today);
      
      setTodayVisits(todayVisits);
      setUpcomingVisits(upcoming);
    } catch (error) {
      console.error('Error fetching visit data:', error);
      setVisits([]);
      setTodayVisits([]);
      setUpcomingVisits([]);
    } finally {
      setLoading(false);
    }
  };

  // Filter visits based on status
  useEffect(() => {
    filterVisits();
  }, [visits, statusFilter]);

  const filterVisits = () => {
    if (statusFilter === 'all') {
      setFilteredVisits(visits);
    } else {
      const filtered = visits.filter(visit => {
        const status = parseInt(visit.status);
        const currentDate = formatDateForSQL(new Date());
        const visitDate = visit.date_visite;

        switch (statusFilter) {
          case 'validated':
            return status === 1;
          case 'ongoing':
            return status !== 1 && visitDate >= currentDate;
          case 'notValidated':
            return status !== 1 && visitDate < currentDate;
          default:
            return true;
        }
      });
      setFilteredVisits(filtered);
    }
  };

  // Fetch clients data
  const fetchClients = async () => {
    try {
      const userId = await AsyncStorage.getItem('userId');
      const email = await AsyncStorage.getItem('email');

      const response = await axios.post(
        `${URL}/phpfolderv2/getids.php`,
        { userId, email },
        { responseType: 'json' }
      );

      setClients(response.data.userData || []);
    } catch (error) {
      console.error('Error fetching client data:', error);
      setClients([]);
    }
  };

  // Fetch vendors data
  const fetchVendors = async () => {
    try {
      const userId = await AsyncStorage.getItem('userId');

      const response = await axios.post(
        `${URL}/phpfolderv2/getvendeur.php`,
        { userId },
        { responseType: 'json' }
      );

      setVendors(response.data.userData || []);
    } catch (error) {
      console.error('Error fetching vendor data:', error);
      setVendors([]);
    }
  };

  // Fetch data when screen is focused
  useFocusEffect(
    React.useCallback(() => {
      fetchVisits();
      fetchClients();
      fetchVendors();
    }, [])
  );

  // Get visit status
  const getVisitStatus = (visit) => {
    const currentDate = formatDateForSQL(new Date());
    const visitDate = visit.date_visite;
    const status = parseInt(visit.status);

    if (status === 1) {
      return 'validated';
    } else if (visitDate >= currentDate) {
      return 'ongoing';
    } else {
      return 'notValidated';
    }
  };

  // Edit visit
  const onEdit = (visit) => {
    setEditingVisit(visit);
    setSelectedClient(visit.id_client.toString());
    setSelectedVendor(visit.id_vendeur.toString());
    setVisitDate(new Date(visit.date_visite));
    setLocation(visit.localisation);
    setTelephone(visit.telephone || '');
    setEditModalVisible(true);
  };

  // Delete visit
  const onDelete = async (visitId) => {
    Alert.alert(
      "Confirm Deletion",
      "Are you sure you want to delete this visit?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive",
          onPress: async () => {
            try {
              await axios.post(
                `${URL}/phpfolderv2/deletevisite.php`,
                { id_visite: visitId },
                { responseType: 'json' }
              );
              fetchVisits();
            } catch (error) {
              console.error('Error deleting visit:', error);
              Alert.alert('Error', 'Failed to delete the visit. Please try again.');
            }
          }
        }
      ]
    );
  };

  // Save new visit
  const onSaveNew = async () => {
    // Validate form
    if (!selectedClient || !selectedVendor || !location) {
      Alert.alert('Missing Information', 'Please fill in all required fields.');
      return;
    }

    try {
      const userId = await AsyncStorage.getItem('userId');
      const data = {
        userId,
        id_vendeur: selectedVendor,
        id_client: selectedClient,
        date_visite: formatDateForSQL(visitDate),
        localisation: location,
        telephone: telephone,
      };
      
      await axios.post(
        `${URL}/phpfolderv2/addvisite.php`,
        data,
        { responseType: 'json' }
      );

      setAddModalVisible(false);
      resetForm();
      fetchVisits();
    } catch (error) {
      console.error('Error saving new visit:', error);
      Alert.alert('Error', 'Failed to save the new visit. Please try again.');
    }
  };

  // Save edited visit
  const onSaveEdit = async () => {
    // Validate form
    if (!selectedClient || !selectedVendor || !location) {
      Alert.alert('Missing Information', 'Please fill in all required fields.');
      return;
    }

    try {
      const userId = await AsyncStorage.getItem('userId');
      const data = {
        userId,
        id_visite: editingVisit.id_visite,
        id_vendeur: selectedVendor,
        id_client: selectedClient,
        date_visite: formatDateForSQL(visitDate),
        localisation: location,
        telephone: telephone,
      };
      
      await axios.post(
        `${URL}/phpfolderv2/updatevisite.php`,
        data,
        { responseType: 'json' }
      );

      setEditModalVisible(false);
      setEditingVisit(null);
      resetForm();
      fetchVisits();
    } catch (error) {
      console.error('Error updating visit:', error);
      Alert.alert('Error', 'Failed to update the visit. Please try again.');
    }
  };

  // Reset form
  const resetForm = () => {
    setSelectedClient('');
    setSelectedVendor('');
    setVisitDate(new Date());
    setLocation('');
    setTelephone('');
  };

  // Validate visit
  const validateVisit = async (visitId) => {
    try {
      await axios.post(
        `${URL}/phpfolderv2/validatevisite.php`,
        { id_visite: visitId },
        { responseType: 'json' }
      );
      fetchVisits();
    } catch (error) {
      console.error('Error validating visit:', error);
      Alert.alert('Error', 'Failed to validate the visit. Please try again.');
    }
  };

  // Render visit item
// Render visit item
const renderVisitItem = ({ item }) => {
  const status = getVisitStatus(item);
  
  return (
    <TouchableOpacity 
      style={styles.visitCard}
      onPress={() => {
        // Only allow editing when touching the card if user is not a vendor
        if (!isVendeur) {
          onEdit(item);
        }
      }}
      activeOpacity={isVendeur ? 1 : 0.7} // Make it appear non-touchable for vendors
    >
      <View style={styles.visitCardHeader}>
        <StatusBadge status={status} />
        <Text style={styles.visitTime}>
          {formatTimeForDisplay(new Date(`${item.date_visite}T12:00:00`))}
        </Text>
      </View>
      
      <Text style={styles.visitTitle}>Visit #{item.id_visite}</Text>
      
      <View style={styles.visitDetails}>
        <View style={styles.visitDetail}>
          <Text style={styles.detailLabel}>Client:</Text>
          <Text style={styles.detailValue}>{item.client_nom} {item.client_prenom}</Text>
        </View>
        
        <View style={styles.visitDetail}>
          <Text style={styles.detailLabel}>Vendor:</Text>
          <Text style={styles.detailValue}>{item.vendeur_nom} {item.vendeur_prenom}</Text>
        </View>
        
        <View style={styles.visitDetail}>
          <Text style={styles.detailLabel}>Location:</Text>
          <Text style={styles.detailValue}>{item.localisation}</Text>
        </View>
      </View>
      
      <View style={styles.visitActions}>
        {!isVendeur && (
          <>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={(e) => {
                e.stopPropagation();
                onEdit(item);
              }}
            >
              <Text style={styles.actionButtonText}>Edit</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.actionButton, styles.deleteButton]}
              onPress={(e) => {
                e.stopPropagation();
                onDelete(item.id_visite);
              }}
            >
              <Text style={[styles.actionButtonText, styles.deleteButtonText]}>Delete</Text>
            </TouchableOpacity>
          </>
        )}
        
        {parseInt(item.status) !== 1 && (
          <TouchableOpacity 
            style={[styles.actionButton, styles.validateButton]}
            onPress={(e) => {
              e.stopPropagation();
              validateVisit(item.id_visite);
            }}
          >
            <Text style={[styles.actionButtonText, styles.validateButtonText]}>Validate</Text>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
};

  // Prepare client and vendor items for picker
  const clientItems = clients.map(client => ({
    label: `${client.nom} ${client.prenom}`,
    value: client.id_client.toString()
  }));
  
  const vendorItems = vendors.map(vendor => ({
    label: `${vendor.nom} ${vendor.prenom}`,
    value: vendor.id_vendeur.toString()
  }));

  // Render visit form modal
  const renderVisitForm = (onSave, modalVisible, setModalVisible) => (
    <Modal
      animationType="slide"
      transparent={true}
      visible={modalVisible}
      onRequestClose={() => {
        setModalVisible(false);
        resetForm();
      }}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {editingVisit ? 'Edit Visit' : 'Create Visit'}
            </Text>
            <TouchableOpacity 
              style={styles.closeButton}
              onPress={() => {
                setModalVisible(false);
                resetForm();
              }}
            >
              <Text style={styles.closeButtonText}>×</Text>
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.modalBody}>
            <Text style={styles.inputLabel}>Client</Text>
            <CustomPicker
              selectedValue={selectedClient}
              onValueChange={(itemValue) => setSelectedClient(itemValue)}
              items={clientItems}
              placeholder="Select Client"
            />
            
            <Text style={styles.inputLabel}>Vendor</Text>
            <CustomPicker
              selectedValue={selectedVendor}
              onValueChange={(itemValue) => setSelectedVendor(itemValue)}
              items={vendorItems}
              placeholder="Select Vendor"
            />
            
            <Text style={styles.inputLabel}>Visit Date</Text>
            <TouchableOpacity 
              style={styles.dateInput}
              onPress={() => setShowDatePicker(true)}
            >
              <Text style={styles.dateText}>{formatDateForDisplay(visitDate)}</Text>
            </TouchableOpacity>
            
            {showDatePicker && (
              <DateTimePicker
                value={visitDate}
                mode="date"
                display="default"
                onChange={(event, selectedDate) => {
                  setShowDatePicker(false);
                  if (selectedDate) {
                    setVisitDate(selectedDate);
                  }
                }}
              />
            )}
            
            <Text style={styles.inputLabel}>Location</Text>
            <TextInput
              style={styles.textInput}
              onChangeText={setLocation}
              value={location}
              placeholder="Enter location"
              placeholderTextColor="#6b7280"
            />
            
            <Text style={styles.inputLabel}>Telephone</Text>
            <TextInput
              style={styles.textInput}
              onChangeText={setTelephone}
              value={telephone}
              placeholder="Enter telephone number"
              placeholderTextColor="#6b7280"
              keyboardType="phone-pad"
            />
          </ScrollView>
          
          <View style={styles.modalFooter}>
            <TouchableOpacity 
              style={styles.modalButton}
              onPress={onSave}
            >
              <LinearGradient
                colors={['#6366f1', '#8b5cf6']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.gradientButton}
              >
                <Text style={styles.buttonText}>
                  {editingVisit ? 'Update Visit' : 'Create Visit'}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  // Render filter tabs
  const renderFilterTabs = () => (
    <View style={styles.filterTabs}>
      <TouchableOpacity
        style={[styles.filterTab, activeTab === 'all' && styles.activeFilterTab]}
        onPress={() => {
          setActiveTab('all');
          setStatusFilter('all');
        }}
      >
        <Text style={[styles.filterTabText, activeTab === 'all' && styles.activeFilterTabText]}>
          All
        </Text>
      </TouchableOpacity>
      
      <TouchableOpacity
        style={[styles.filterTab, activeTab === 'validated' && styles.activeFilterTab]}
        onPress={() => {
          setActiveTab('validated');
          setStatusFilter('validated');
        }}
      >
        <Text style={[styles.filterTabText, activeTab === 'validated' && styles.activeFilterTabText]}>
          Validated
        </Text>
      </TouchableOpacity>
      
      <TouchableOpacity
        style={[styles.filterTab, activeTab === 'ongoing' && styles.activeFilterTab]}
        onPress={() => {
          setActiveTab('ongoing');
          setStatusFilter('ongoing');
        }}
      >
        <Text style={[styles.filterTabText, activeTab === 'ongoing' && styles.activeFilterTabText]}>
          Ongoing
        </Text>
      </TouchableOpacity>
      
      <TouchableOpacity
        style={[styles.filterTab, activeTab === 'notValidated' && styles.activeFilterTab]}
        onPress={() => {
          setActiveTab('notValidated');
          setStatusFilter('notValidated');
        }}
      >
        <Text style={[styles.filterTabText, activeTab === 'notValidated' && styles.activeFilterTabText]}>
          Pending
        </Text>
      </TouchableOpacity>
    </View>
  );

  // Render team avatars
  const renderTeamAvatars = () => {
    const colors = ['#f97316', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b'];
    const vendorAvatars = vendors.slice(0, 5).map((vendor, index) => (
      <Avatar 
        key={vendor.id_vendeur} 
        letter={vendor.nom.charAt(0)} 
        color={colors[index % colors.length]} 
      />
    ));
    
    return (
      <View style={styles.teamContainer}>
        <Text style={styles.teamTitle}>Your Team</Text>
        <View style={styles.avatarRow}>
          {vendorAvatars}
          {vendors.length > 5 && (
            <View style={styles.moreAvatar}>
              <Text style={styles.moreAvatarText}>+{vendors.length - 5}</Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  // Render empty state
  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyTitle}>No visits found</Text>
      <Text style={styles.emptySubtitle}>
        {statusFilter !== 'all' 
          ? 'Try changing your filter to see more visits' 
          : 'Add your first visit by tapping the + button'}
      </Text>
      
      {!isVendeur && (
        <TouchableOpacity
          style={styles.emptyButton}
          onPress={() => {
            resetForm();
            setAddModalVisible(true);
          }}
        >
          <LinearGradient
            colors={['#6366f1', '#8b5cf6']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.gradientButton}
          >
            <Text style={styles.buttonText}>Create Visit</Text>
          </LinearGradient>
        </TouchableOpacity>
      )}
    </View>
  );

  // Render loading state
  const renderLoading = () => (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#6366f1" />
      <Text style={styles.loadingText}>Loading visits...</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#111827" />
      
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hello, {userName.split(' ')[0]} 👋</Text>
          <Text style={styles.headerTitle}>Your Visit Planning</Text>
        </View>
        
        {!isVendeur && (
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => {
              resetForm();
              setAddModalVisible(true);
            }}
          >
            <LinearGradient
              colors={['#6366f1', '#8b5cf6']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.gradientButton}
            >
              <Text style={styles.addButtonText}>+</Text>
            </LinearGradient>
          </TouchableOpacity>
        )}
      </View>
      
      {/* Team Avatars */}
      {vendors.length > 0 && renderTeamAvatars()}
      
      {/* Filter Tabs */}
      {renderFilterTabs()}
      
      {/* Visit List */}
      {loading ? (
        renderLoading()
      ) : (
        <View style={styles.content}>
          {filteredVisits.length > 0 ? (
            <FlatList
              data={filteredVisits}
              renderItem={renderVisitItem}
              keyExtractor={(item) => item.id_visite.toString()}
              contentContainerStyle={styles.visitList}
              showsVerticalScrollIndicator={false}
            />
          ) : (
            renderEmptyState()
          )}
        </View>
      )}
      
      {/* Modals */}
      {renderVisitForm(onSaveNew, addModalVisible, setAddModalVisible)}
      {renderVisitForm(onSaveEdit, editModalVisible, setEditModalVisible)}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 15,
  },
  greeting: {
    fontSize: 16,
    color: '#9ca3af',
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000000',
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
  },
  gradientButton: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 22,
  },
  addButtonText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  teamContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  teamTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
    marginBottom: 12,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: -10,
    borderWidth: 2,
    borderColor: '#111827',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  moreAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#374151',
    borderWidth: 2,
    borderColor: '#111827',
  },
  moreAvatarText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  filterTabs: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 15,
  },
  filterTab: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    marginRight: 8,
    backgroundColor: '#1f2937',
  },
  activeFilterTab: {
    backgroundColor: '#6366f1',
  },
  filterTabText: {
    fontSize: 14,
    color: '#9ca3af',
  },
  activeFilterTabText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  visitList: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  visitCard: {
    backgroundColor: '#1f2937',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  visitCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ffffff',
  },
  visitTime: {
    fontSize: 14,
    color: '#9ca3af',
  },
  visitTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 12,
  },
  visitDetails: {
    marginBottom: 16,
  },
  visitDetail: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  detailLabel: {
    width: 70,
    fontSize: 14,
    color: '#9ca3af',
  },
  detailValue: {
    flex: 1,
    fontSize: 14,
    color: '#ffffff',
  },
  visitActions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#374151',
    paddingTop: 12,
  },
  actionButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: '#374151',
    marginRight: 8,
  },
  deleteButton: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
  },
  validateButton: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#ffffff',
  },
  deleteButtonText: {
    color: '#f87171',
  },
  validateButtonText: {
    color: '#4ade80',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#9ca3af',
    textAlign: 'center',
    marginBottom: 24,
  },
  emptyButton: {
    width: 200,
    height: 48,
    borderRadius: 24,
    overflow: 'hidden',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#9ca3af',
    marginTop: 12,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    width: width * 0.9,
    maxHeight: height * 0.8,
    backgroundColor: '#1f2937',
    borderRadius: 20,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#374151',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  closeButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#374151',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 20,
    color: '#ffffff',
    lineHeight: 28,
  },
  modalBody: {
    padding: 20,
    maxHeight: height * 0.5,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#9ca3af',
    marginBottom: 8,
  },
  pickerContainer: {
    backgroundColor: '#374151',
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
  },
  picker: {
    height: 50,
    color: '#ffffff',
    backgroundColor: '#374151',
  },
  pickerButton: {
    height: 50,
    backgroundColor: '#374151',
    borderRadius: 12,
    paddingHorizontal: 16,
    justifyContent: 'center',
    marginBottom: 16,
  },
  pickerButtonText: {
    fontSize: 16,
    color: '#ffffff',
  },
  pickerModalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  pickerModalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
  },
  pickerModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  pickerModalCancel: {
    fontSize: 16,
    color: '#6b7280',
  },
  pickerModalDone: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6366f1',
  },
  dateInput: {
    height: 50,
    backgroundColor: '#374151',
    borderRadius: 12,
    paddingHorizontal: 16,
    justifyContent: 'center',
    marginBottom: 16,
  },
  dateText: {
    fontSize: 16,
    color: '#ffffff',
  },
  textInput: {
    height: 50,
    backgroundColor: '#374151',
    borderRadius: 12,
    paddingHorizontal: 16,
    color: '#ffffff',
    marginBottom: 16,
  },
  modalFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#374151',
  },
  modalButton: {
    height: 50,
    borderRadius: 25,
    overflow: 'hidden',
  },
});

export default VosPlanning;