"use client"

import { useState, useEffect, useRef } from "react"
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  StatusBar,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Easing,
} from "react-native"
import { useNavigation } from "@react-navigation/native"
import axios from "axios"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { URL } from "@env"
import { Ionicons, MaterialIcons, Feather, FontAwesome5 } from "@expo/vector-icons"
import { LinearGradient } from "expo-linear-gradient"
import { BlurView } from "expo-blur"

// Get device dimensions
const { width, height } = Dimensions.get("window")

const HomeLogin = () => {
  const navigation = useNavigation()
  const [showGif, setShowGif] = useState(true)
  const [showContent, setShowContent] = useState(false)
  const [showLogin, setShowLogin] = useState(false)

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current
  const slideAnim = useRef(new Animated.Value(50)).current
  const loginSlideAnim = useRef(new Animated.Value(height)).current
  const overlayOpacity = useRef(new Animated.Value(0)).current
  const scaleAnim = useRef(new Animated.Value(0.8)).current
  const rotateAnim = useRef(new Animated.Value(0)).current
  const pulseAnim = useRef(new Animated.Value(1)).current
  const shakeAnim = useRef(new Animated.Value(0)).current
  const buttonScaleAnim = useRef(new Animated.Value(1)).current
  const backgroundAnim = useRef(new Animated.Value(0)).current

  // Floating particles
  const particle1 = useRef(new Animated.Value(0)).current
  const particle2 = useRef(new Animated.Value(0)).current
  const particle3 = useRef(new Animated.Value(0)).current
  const particle4 = useRef(new Animated.Value(0)).current

  // Login state
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [errorMessage, setErrorMessage] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [emailFocused, setEmailFocused] = useState(false)
  const [passwordFocused, setPasswordFocused] = useState(false)

  useEffect(() => {
    StatusBar.setBarStyle("light-content")
    if (Platform.OS === "android") {
      StatusBar.setBackgroundColor("transparent", true)
      StatusBar.setTranslucent(true)
    }

    const gifTimer = setTimeout(() => {
      setShowGif(false)
      setShowContent(true)
    }, 3000) // Reduced from 8500ms

    return () => clearTimeout(gifTimer)
  }, [])

  useEffect(() => {
    if (showContent) {
      // Main entrance animations
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 1200,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 1000,
          easing: Easing.out(Easing.back(1.2)),
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.out(Easing.back(1.1)),
          useNativeDriver: true,
        }),
        Animated.timing(backgroundAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: false,
        }),
      ]).start()

      // Continuous animations
      startContinuousAnimations()
    }
  }, [showContent])

  useEffect(() => {
    if (showLogin) {
      Animated.parallel([
        Animated.spring(loginSlideAnim, {
          toValue: 0,
          tension: 65,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(overlayOpacity, {
          toValue: 0.8,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start()
    }
  }, [showLogin])

  const startContinuousAnimations = () => {
    // Pulse animation for logo
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 2000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    ).start()

    // Floating particles
    const createParticleAnimation = (particle, duration, delay = 0) => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(particle, {
            toValue: 1,
            duration: duration,
            delay: delay,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(particle, {
            toValue: 0,
            duration: duration,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
      ).start()
    }

    createParticleAnimation(particle1, 4000, 0)
    createParticleAnimation(particle2, 3500, 1000)
    createParticleAnimation(particle3, 4500, 2000)
    createParticleAnimation(particle4, 3000, 1500)

    // Rotation animation
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 20000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    ).start()
  }

  const handleStartPress = () => {
    Animated.sequence([
      Animated.timing(buttonScaleAnim, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(buttonScaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start()
    setShowLogin(true)
  }

  const handleCloseLogin = () => {
    Animated.parallel([
      Animated.spring(loginSlideAnim, {
        toValue: height,
        tension: 65,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.timing(overlayOpacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setShowLogin(false)
      setEmail("")
      setPassword("")
      setErrorMessage("")
    })
  }

  const triggerShakeAnimation = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 100, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 100, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 100, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 100, useNativeDriver: true }),
    ]).start()
  }

  // Save user data
  const saveUserData = async (id, email, nom, prenom) => {
    try {
      await AsyncStorage.setItem("userId", id.toString())
      await AsyncStorage.setItem("email", email)
      const fullName = `${nom} ${prenom}`
      await AsyncStorage.setItem("fullname", fullName)
      console.log("User data saved successfully!")
      console.log(fullName)
    } catch (error) {
      console.error("Error saving user data:", error)
    }
  }

  const handleLogin = async () => {
    try {
      setErrorMessage("")
      setIsLoading(true)

      if (!email.includes("@")) {
        setErrorMessage("Invalid email")
        setIsLoading(false)
        triggerShakeAnimation()
        return
      }

      const emailParts = email.split("@")
      const domain = emailParts[1]

      const validDomains = [
        "vendeur.com",
        "commerciale.com",
        "livreur.com",
        "comptable.com",
        "receptionist.com",
        "operateur.com",
        "achat.com",
      ]

      if (!validDomains.includes(domain)) {
        setErrorMessage("Invalid email domain.")
        setIsLoading(false)
        triggerShakeAnimation()
        return
      }

      const response = await axios.post(`${URL}/phpfolder/login.php`, {
        email: email,
        password: password,
      })

      setIsLoading(false)

      if (response.data.message === "Login successful") {
        // Success animation
        Animated.timing(scaleAnim, {
          toValue: 1.1,
          duration: 200,
          useNativeDriver: true,
        }).start(() => {
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
          }).start()
        })

        await saveUserData(response.data.id, email, response.data.nom, response.data.prenom)
        navigation.navigate("RoleNavigation", { userRole: domain })
      } else {
        setErrorMessage("Invalid login credentials.")
        triggerShakeAnimation()
      }
    } catch (error) {
      console.error("Error during login:", error)
      setIsLoading(false)
      setErrorMessage("Connection error. Please try again.")
      triggerShakeAnimation()
    }
  }

  const backgroundInterpolation = backgroundAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["rgba(0,0,0,0.3)", "rgba(0,0,0,0.5)"],
  })

  if (showGif) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#1A1D29" translucent />
        <View style={styles.loadingBackground}>
          <Animated.View
            style={[
              styles.loadingContent,
              {
                transform: [{ scale: pulseAnim }],
              },
            ]}
          >
            <View style={styles.loadingIconContainer}>
              <FontAwesome5 name="warehouse" size={50} color="#ffffff" />
              <View style={styles.loadingDots}>
                <View style={[styles.dot, styles.dot1]} />
                <View style={[styles.dot, styles.dot2]} />
                <View style={[styles.dot, styles.dot3]} />
              </View>
            </View>
            <Text style={styles.loadingTitle}>WareCom</Text>
            <Text style={styles.loadingSubtitle}>Preparing your workspace...</Text>
          </Animated.View>
        </View>
      </View>
    )
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      {/* Background with Parallax Effect */}
      <View style={styles.backgroundContainer}>
        <Image source={require("../img/logo5.jpg")} style={styles.backgroundImage} resizeMode="cover" />
        <Animated.View style={[styles.backgroundOverlay, { backgroundColor: backgroundInterpolation }]} />

        {/* Floating Particles */}
        <Animated.View
          style={[
            styles.particle,
            styles.particle1,
            {
              transform: [
                {
                  translateY: particle1.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -30],
                  }),
                },
                {
                  translateX: particle1.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, 20],
                  }),
                },
              ],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.particle,
            styles.particle2,
            {
              transform: [
                {
                  translateY: particle2.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, 25],
                  }),
                },
                {
                  translateX: particle2.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -15],
                  }),
                },
              ],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.particle,
            styles.particle3,
            {
              transform: [
                {
                  translateY: particle3.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, -20],
                  }),
                },
              ],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.particle,
            styles.particle4,
            {
              transform: [
                {
                  rotate: rotateAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ["0deg", "360deg"],
                  }),
                },
              ],
            },
          ]}
        />
      </View>

      {/* Overlay for login */}
      {showLogin && (
        <Animated.View style={[styles.overlay, { opacity: overlayOpacity }]}>
          <TouchableOpacity style={styles.overlayTouchable} onPress={handleCloseLogin} activeOpacity={1} />
        </Animated.View>
      )}

      {/* Main Content */}
      <ScrollView contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
        <Animated.View
          style={[
            styles.logoSection,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }, { scale: scaleAnim }],
            },
          ]}
        >
          <Animated.View
            style={[
              styles.logoContainer,
              {
                transform: [{ scale: pulseAnim }],
              },
            ]}
          >
            <LinearGradient colors={["#667eea", "#764ba2"]} style={styles.logoGradient}>
              <FontAwesome5 name="warehouse" size={40} color="#ffffff" />
            </LinearGradient>
          </Animated.View>
        </Animated.View>

        <Animated.View
          style={[
            styles.welcomeContainer,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <Text style={styles.welcomeTitle}>Welcome to WareCom</Text>
          <Text style={styles.welcomeSubtitle}>
            Streamline your warehouse operations with our comprehensive management solution
          </Text>


          <View style={styles.featuresContainer}>
            <View style={styles.featureItem}>
              <Ionicons name="cube-outline" size={24} color="#ffffff" />
              <Text style={styles.featureText}>Inventory Management</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="analytics-outline" size={24} color="#ffffff" />
              <Text style={styles.featureText}>Real-time Analytics</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="shield-checkmark-outline" size={24} color="#ffffff" />
              <Text style={styles.featureText}>Secure & Reliable</Text>
            </View>
          </View>

          <Animated.View style={{ transform: [{ scale: buttonScaleAnim }] }}>
            <TouchableOpacity style={styles.startButton} onPress={handleStartPress} activeOpacity={0.9}>
              <LinearGradient colors={["#667eea", "#764ba2"]} style={styles.startButtonGradient}>
                <Text style={styles.startButtonText}>Get Started</Text>
                <Ionicons name="arrow-forward" size={20} color="#ffffff" style={styles.startButtonIcon} />
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
        </Animated.View>
      </ScrollView>

      {/* Enhanced Login Modal */}
      {showLogin && (
        <Animated.View style={[styles.loginModal, { transform: [{ translateY: loginSlideAnim }] }]}>
          <BlurView intensity={100} style={styles.loginBlur}>
            <View style={styles.loginHeader}>
              <View style={styles.loginIndicator} />
              <TouchableOpacity style={styles.closeButton} onPress={handleCloseLogin}>
                <Ionicons name="close" size={24} color="#8E8E93" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.loginScrollView} showsVerticalScrollIndicator={false}>
              <Animated.View style={[styles.loginContent, { transform: [{ translateX: shakeAnim }] }]}>
                <View style={styles.loginTitleContainer}>
                  <LinearGradient colors={["#667eea", "#764ba2"]} style={styles.loginIconGradient}>
                    <MaterialIcons name="security" size={24} color="#ffffff" />
                  </LinearGradient>
                  <Text style={styles.loginTitle}>Secure Login</Text>
                  <Text style={styles.loginSubtitle}>Please authenticate to access your workspace dashboard</Text>
                </View>

                {/* Email Input */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Email Address</Text>
                  <Animated.View style={[styles.inputContainer, emailFocused && styles.inputContainerFocused]}>
                    <Ionicons
                      name="mail-outline"
                      size={20}
                      color={emailFocused ? "#667eea" : "#8E8E93"}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.input}
                      placeholder="example@domain.com"
                      value={email}
                      onChangeText={setEmail}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      placeholderTextColor="#8E8E93"
                      onFocus={() => setEmailFocused(true)}
                      onBlur={() => setEmailFocused(false)}
                    />
                    {email.length > 0 && (
                      <Ionicons
                        name={email.includes("@") ? "checkmark-circle" : "close-circle"}
                        size={20}
                        color={email.includes("@") ? "#34C759" : "#FF3B30"}
                      />
                    )}
                  </Animated.View>
                </View>

                {/* Password Input */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Password</Text>
                  <Animated.View style={[styles.inputContainer, passwordFocused && styles.inputContainerFocused]}>
                    <Ionicons
                      name="lock-closed-outline"
                      size={20}
                      color={passwordFocused ? "#667eea" : "#8E8E93"}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.input}
                      placeholder="••••••••"
                      value={password}
                      onChangeText={setPassword}
                      secureTextEntry={!showPassword}
                      placeholderTextColor="#8E8E93"
                      onFocus={() => setPasswordFocused(true)}
                      onBlur={() => setPasswordFocused(false)}
                    />
                    <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.passwordToggle}>
                      <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={20} color="#8E8E93" />
                    </TouchableOpacity>
                  </Animated.View>
                </View>

                {/* Error Message */}
                {errorMessage ? (
                  <Animated.View style={styles.errorContainer}>
                    <Ionicons name="alert-circle" size={16} color="#FF3B30" />
                    <Text style={styles.errorMessage}>{errorMessage}</Text>
                  </Animated.View>
                ) : null}

                {/* Login Button */}
                <TouchableOpacity
                  style={[styles.loginButton, isLoading && styles.loginButtonLoading]}
                  onPress={handleLogin}
                  disabled={isLoading}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={isLoading ? ["#8E8E93", "#8E8E93"] : ["#667eea", "#764ba2"]}
                    style={styles.loginButtonGradient}
                  >
                    {isLoading ? (
                      <View style={styles.loadingContainer}>
                        <ActivityIndicator color="#ffffff" size="small" />
                        <Text style={styles.loadingText}>Authenticating...</Text>
                      </View>
                    ) : (
                      <View style={styles.buttonContent}>
                        <Text style={styles.loginButtonText}>Sign In</Text>
                        <Ionicons name="arrow-forward" size={18} color="#ffffff" />
                      </View>
                    )}
                  </LinearGradient>
                </TouchableOpacity>

                {/* Security Info */}
                <View style={styles.securityInfo}>
                  <Feather name="shield" size={16} color="#8E8E93" />
                  <Text style={styles.securityText}>Your credentials are encrypted and secure</Text>
                </View>
              </Animated.View>
            </ScrollView>
          </BlurView>
        </Animated.View>
      )}
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
   logoSection: {
    alignItems: "center",
    marginBottom: 40,
  },
  logoContainer: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  logoBackground: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "#4A90E2",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#4A90E2",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 12,
    borderWidth: 3,
    borderColor: "rgba(255, 255, 255, 0.2)",
  },
    logoGlow: {
    position: "absolute",
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(74, 144, 226, 0.2)",
    zIndex: -1,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: "#1A1D29",
  },
  loadingBackground: {
    flex: 1,
    backgroundColor: "#1A1D29",
    justifyContent: "center",
    alignItems: "center",
  },
  loadingContent: {
    alignItems: "center",
  },
  loadingIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(74, 144, 226, 0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 32,
    borderWidth: 2,
    borderColor: "rgba(74, 144, 226, 0.3)",
  },
  loadingDots: {
    flexDirection: "row",
    marginTop: 16,
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#4A90E2",
  },
  dot1: {
    opacity: 0.4,
  },
  dot2: {
    opacity: 0.7,
  },
  dot3: {
    opacity: 1,
  },
  loadingTitle: {
    fontSize: 32,
    fontWeight: "800",
    color: "#ffffff",
    marginBottom: 8,
    letterSpacing: -0.8,
  },
  loadingSubtitle: {
    fontSize: 16,
    color: "rgba(255,255,255,0.8)",
    marginBottom: 32,
  },
  loadingIndicator: {
    marginTop: 16,
  },
  backgroundContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  backgroundImage: {
    width: width,
    height: height,
  },
  backgroundOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  particle: {
    position: "absolute",
    borderRadius: 50,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  particle1: {
    width: 60,
    height: 60,
    top: height * 0.15,
    right: width * 0.1,
  },
  particle2: {
    width: 40,
    height: 40,
    top: height * 0.4,
    left: width * 0.05,
  },
  particle3: {
    width: 80,
    height: 80,
    bottom: height * 0.3,
    right: width * 0.15,
  },
  particle4: {
    width: 20,
    height: 20,
    top: height * 0.6,
    left: width * 0.8,
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "black",
    zIndex: 1,
  },
  overlayTouchable: {
    flex: 1,
  },
  contentContainer: {
    flexGrow: 1,
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingTop: Platform.OS === "ios" ? 60 : 40,
    paddingBottom: 40,
  },
  logoSection: {
    alignItems: "center",
    marginTop: 40,
  },
  logoContainer: {
    marginBottom: 20,
  },
  logoGradient: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#667eea",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
    
  },
  welcomeContainer: {
    alignItems: "center",
    paddingHorizontal: 16,
  },
  welcomeTitle: {
    fontSize: 30,
    fontWeight: "800",
    color: "#ffffff",
    textAlign: "center",
    marginBottom: 16,
    textShadowColor: "rgba(0, 0, 0, 0.5)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
    letterSpacing: -0.5,
  },
  welcomeSubtitle: {
    fontSize: 18,
    color: "rgba(255,255,255,0.9)",
    textAlign: "center",
    marginBottom: 12,
    lineHeight: 26,
    textShadowColor: "rgba(0, 0, 0, 0.3)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  welcomeDescription: {
    fontSize: 16,
    color: "rgba(255,255,255,0.8)",
    textAlign: "center",
    marginBottom: 32,
    lineHeight: 24,
    textShadowColor: "rgba(0, 0, 0, 0.3)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  featuresContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    width: "100%",
    marginBottom: 40,
  },
  featureItem: {
    alignItems: "center",
    flex: 1,
  },
  featureText: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 12,
    fontWeight: "600",
    marginTop: 8,
    textAlign: "center",
  },
  startButton: {
    borderRadius: 25,
    shadowColor: "#667eea",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
    marginTop:-25
  },
  startButtonGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 18,
    paddingHorizontal: 32,
    borderRadius: 25,
  },
  startButtonText: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "700",
    marginRight: 8,
  },
  startButtonIcon: {
    marginLeft: 4,
  },
  loginModal: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    maxHeight: height * 0.85,
    zIndex: 2,
  },
  loginBlur: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.95)",
  },
  loginHeader: {
    alignItems: "center",
    paddingTop: 12,
    paddingBottom: 8,
    position: "relative",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.05)",
  },
  loginIndicator: {
    width: 40,
    height: 4,
    backgroundColor: "#E0E0E0",
    borderRadius: 2,
  },
  closeButton: {
    position: "absolute",
    right: 20,
    top: 8,
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.05)",
  },
  loginScrollView: {
    maxHeight: height * 0.7,
  },
  loginContent: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: Platform.OS === "ios" ? 34 : 20,
  },
  loginTitleContainer: {
    alignItems: "center",
    marginBottom: 32,
  },
  loginIconGradient: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  loginTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: "#1D1D1F",
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  loginSubtitle: {
    fontSize: 16,
    color: "#8E8E93",
    textAlign: "center",
    lineHeight: 22,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1D1D1F",
    marginBottom: 8,
    marginLeft: 4,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8F9FA",
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderWidth: 2,
    borderColor: "#F2F2F7",
  },
  inputContainerFocused: {
    borderColor: "#667eea",
    backgroundColor: "#ffffff",
    shadowColor: "#667eea",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: "#1D1D1F",
    fontWeight: "500",
  },
  passwordToggle: {
    padding: 4,
  },
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 59, 48, 0.1)",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 20,
  },
  errorMessage: {
    color: "#FF3B30",
    fontSize: 14,
    fontWeight: "500",
    marginLeft: 8,
    flex: 1,
  },
  loginButton: {
    borderRadius: 16,
    marginBottom: 24,
    shadowColor: "#667eea",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  loginButtonLoading: {
    shadowOpacity: 0.1,
  },
  loginButtonGradient: {
    paddingVertical: 18,
    paddingHorizontal: 24,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  loginButtonText: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "700",
    marginRight: 8,
  },
  loadingText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 12,
  },
  securityInfo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  securityText: {
    color: "#8E8E93",
    fontSize: 12,
    fontWeight: "500",
    marginLeft: 8,
    textAlign: "center",
    lineHeight: 16,
  },
})

export default HomeLogin
