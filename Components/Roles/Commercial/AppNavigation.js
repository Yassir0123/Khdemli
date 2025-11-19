import 'react-native-gesture-handler';
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import VosClients from '../interfaces/Clients/VosClients';
import Productsroutes from '../interfaces/Products/productsroutes';
import visite from '../interfaces/Commandes/visite';
import CommandeRoute from '../interfaces/Commandes/CommandeRoutes';
import VosVendeurs from '../interfaces/Commandes/VosVendeurs';
const Tab = createBottomTabNavigator();

const AppNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false, // This removes the headers
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          if (route.name === 'Home') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Stock') {
            iconName = focused ? 'cube' : 'cube-outline';
          } else if (route.name === 'Message') {
            iconName = focused ? 'chatbubbles' : 'chatbubbles-outline';
          } else if (route.name === 'Order') {
            iconName = focused ? 'clipboard' : 'clipboard-outline';
          }else if (route.name === 'Vos_Vendeur') {
            iconName = focused ? 'people' : 'people-outline';
          } 
          else if (route.name === 'Planning') {
            iconName = focused ? 'calendar' : 'calendar-outline';  // Updated icon for Planning
          }


          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: 'blue',
        tabBarInactiveTintColor: 'gray',
        tabBarStyle: { display: 'flex' },
      })}
    >
      <Tab.Screen name="Home" component={VosClients} />
      <Tab.Screen name="Stock" component={Productsroutes} />
      <Tab.Screen name="Order" component={CommandeRoute} />
      <Tab.Screen name="Vos_Vendeur" component={VosVendeurs} />
      <Tab.Screen name="Planning" component={visite} />
    </Tab.Navigator>
  );
};

export default AppNavigator;
