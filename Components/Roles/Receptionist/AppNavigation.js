import 'react-native-gesture-handler';
import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Message from '../interfaces/Message/Message';
import inventaire from '../interfaces/Products/inventaireroute';
import RecepChain from '../interfaces/Commandes/RecepChain';
import Newproductroutes from '../interfaces/Products/newproductroutes';
import Newcartonroutes from '../interfaces/Products/newcartonroutes';
import Thirdproductsroutes from '../interfaces/Products/Thirdproductsroutes';
import Newdemarqueroutes from '../interfaces/Products/demarquesroutes';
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
                    } else if (route.name === 'Add a Category') {
                        iconName = focused ? 'add-circle' : 'add-circle-outline';
                    } else if (route.name === 'Alert') {
                        iconName = focused ? 'chatbox' : 'chatbox-outline';
                    } else if (route.name === 'Suppliers') {
                        iconName = focused ? 'people' : 'people-outline';
                    } else if (route.name === 'Cartons') {
                        // Use a distinct icon for the Cartons tab
                        iconName = focused ? 'archive' : 'archive-outline';
                    }
                    else if (route.name === 'Inventaire') {
                        // Use a distinct icon for the Cartons tab
                        iconName = focused ? 'list' : 'list-outline';
                    }
                    else if (route.name === 'Demarque') {
                        // Use a distinct icon for the Cartons tab
                        iconName = focused ? 'cube' : 'cube-outline';
                    }
                    return <Ionicons name={iconName} size={size} color={color} />;
                },
                tabBarActiveTintColor: 'blue',
                tabBarInactiveTintColor: 'gray',
            })}
        >
            <Tab.Screen name="Home" component={Newproductroutes} />
            <Tab.Screen name="Add a Category" component={Thirdproductsroutes} />
            <Tab.Screen name="Alert" component={Message} />
            <Tab.Screen name="Suppliers" component={RecepChain} />
            <Tab.Screen name="Cartons" component={Newcartonroutes} />
            <Tab.Screen name="Inventaire" component={inventaire} />
            <Tab.Screen name="Demarque" component={Newdemarqueroutes} />
        </Tab.Navigator>
    );
}

export default AppNavigator;
