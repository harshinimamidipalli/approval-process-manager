import * as React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { supabase } from "./supabase"; // ✅ our supabase client

// Screens
import SplashScreen from "./Screens/SplashScreen";
import LoginScreen from "./Screens/LoginScreen";
import RequesterScreen from "./Screens/RequesterScreen";
import AuthorizerScreen from "./Screens/AuthorizerScreen";
import ApproverScreen from "./Screens/ApproverScreen";
import CoordinatorScreen from "./Screens/CoordinatorScreen";
import ProprietorScreen from "./Screens/ProprietorScreen";
import NewRequestScreen from "./Screens/NewRequestScreen";
import RequestDetailsScreen from "./Screens/RequestDetailsScreen";
//import SignUpScreen from './screens/SignUpScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  // ✅ Test Supabase connection once when app starts
  React.useEffect(() => {
    const testConnection = async () => {
      const { data, error } = await supabase.from("users").select("*");
      if (error) {
        console.log("❌ Supabase Error:", error.message);
      } else {
        console.log("✅ Supabase Connected, Users:", data);
      }
    };
    testConnection();
  }, []);

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{ headerShown: false }}
      >
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Requester" component={RequesterScreen} />
        <Stack.Screen name="Authorizer" component={AuthorizerScreen} />
        <Stack.Screen name="Approver" component={ApproverScreen} />
        <Stack.Screen name="Coordinator" component={CoordinatorScreen} />
        <Stack.Screen name="Proprietor" component={ProprietorScreen} />
        <Stack.Screen name="NewRequest" component={NewRequestScreen} />
        <Stack.Screen name="RequestDetails" component={RequestDetailsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
