import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from '@react-navigation/native';
import {
  authenticateBiometric,
  saveBiometricEnabled,
  loadBiometricEnabled,
  saveRefreshToken,
  clearSavedRefreshToken,
} from "../utils/biometrics";
import { supabase } from "../config/supabase";
import { useCoins } from "../context/CoinsContext";
import * as Clipboard from 'expo-clipboard';

export default function ProfileScreen({ navigation }) {
  const [fingerEnabled, setFingerEnabled] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const { manekiCoins, addCoins, getTransactionHistory } = useCoins();

  const [modalVisible, setModalVisible] = useState(false);
  const [modalData, setModalData] = useState({
    title: "",
    message: "",
    type: "info",
    onConfirm: null,
  });

  // NUEVA FUNCIÓN: Copiar ID al portapapeles
  const copyToClipboard = async (text) => {
    try {
      await Clipboard.setStringAsync(text);
      Alert.alert(
        '✅ ID Copiado',
        'El ID ha sido copiado al portapapeles',
        [{ text: 'Aceptar' }]
      );
    } catch (error) {
      console.error('Error copiando al portapapeles:', error);
      Alert.alert(
        '❌ Error',
        'No se pudo copiar el ID',
        [{ text: 'Aceptar' }]
      );
    }
  };

  // Función para cargar datos del perfil
  const loadUserProfile = async () => {
    try {
      const enabled = await loadBiometricEnabled();
      setFingerEnabled(enabled);

      const { data: authUser } = await supabase.auth.getUser();
      const userId = authUser?.user?.id;
      if (!userId) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("usuarios")
        .select("*")
        .eq("id", userId)
        .single();

      if (error) console.log("⚠ Error obteniendo perfil:", error);

      setUserProfile(data);
    } catch (error) {
      console.error("Error cargando perfil:", error);
    } finally {
      setLoading(false);
    }
  };

  // Carga inicial
  useEffect(() => {
    loadUserProfile();
  }, []);

  // Recargar cuando la pantalla recibe foco
  useFocusEffect(
    React.useCallback(() => {
      loadUserProfile();
    }, [])
  );

  const showCustomAlert = (title, message, type = "info", onConfirm = null, twoButtons = false) => {
    setModalData({ 
      title, 
      message, 
      type, 
      onConfirm,
      twoButtons
    });
    setModalVisible(true);
  };

  const activateFingerprint = async () => {
    const ok = await authenticateBiometric("Registrar Huella");
    if (!ok) return showCustomAlert("Error", "Huella no aceptada ❌", "error");

    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData?.session?.refresh_token;

    await saveRefreshToken(token);
    await saveBiometricEnabled(true);
    setFingerEnabled(true);
    showCustomAlert("✅ Hecho!", "Huella Activada", "success");
  };

  const disableFingerprint = async () => {
    await clearSavedRefreshToken();
    await saveBiometricEnabled(false);
    setFingerEnabled(false);
    showCustomAlert("❌ Huella desactivada", "Se usará contraseña", "warning");
  };

  const handleDailyBonus = () => {
    const bonusAmount = 1000;
    const newBalance = addCoins(bonusAmount, 'Bono diario');
    showCustomAlert(
      "¡Bono Diario! 🎁", 
      `Has recibido ${bonusAmount.toLocaleString()} Maneki Coins.\n\nTu nuevo saldo es: ${newBalance.toLocaleString()} MC`, 
      "success"
    );
  };

  const handleQuickDeposit = (amount) => {
    const newBalance = addCoins(amount, 'Recarga rápida desde Perfil');
    showCustomAlert(
      "Recarga Exitosa ✅",
      `Has agregado ${amount.toLocaleString()} Maneki Coins a tu cuenta.\n\nNuevo saldo: ${newBalance.toLocaleString()} MC`,
      "success"
    );
  };

  // ✅ SOLO HUELLA DIGITAL - Eliminados INE y Escaneo Facial
  const verificationSteps = [
    {
      icon: "finger-print",
      title: "Huella Dactilar",
      description: fingerEnabled ? "Desactivar huella" : "Activar acceso por huella",
      completed: fingerEnabled,
      biometric: true,
    },
  ];

  const handleVerificationPress = (step) => {
    if (step.biometric) {
      return fingerEnabled ? disableFingerprint() : activateFingerprint();
    }
    showCustomAlert("🚧 Próximamente", "Esta función estará disponible pronto ✅");
  };

  // Obtener estadísticas de transacciones
  const transactions = getTransactionHistory();
  const totalDeposits = transactions.filter(t => t.type === 'deposit').length;
  const totalWithdrawals = transactions.filter(t => t.type === 'withdrawal').length;
  const gamesPlayed = totalWithdrawals;

  const menuOptions = [
    { icon: "person", title: "Editar Perfil", screen: "EditProfile" },
    { icon: "wallet", title: "Mi Cartera", screen: "Wallet" },
    { icon: "cash", title: "Recargar Fichas", screen: "Transferir" },
    { icon: "gift", title: "Bono Diario", screen: "DailyBonus" },
    { icon: "log-out", title: "Cerrar Sesión", screen: "Logout" },
  ];

  const handleMenuPress = (item) => {
    switch (item.screen) {
      case "Logout":
        showCustomAlert(
          "Cerrar Sesión",
          "¿Estás seguro de que quieres cerrar sesión?",
          "warning",
          () => navigation.replace("Login"),
          true
        );
        break;
      case "Wallet":
        navigation.navigate("Wallet");
        break;
      case "Transferir":
        navigation.navigate("Transferir");
        break;
      case "DailyBonus":
        handleDailyBonus();
        break;
      case "EditProfile":
        navigation.navigate("EditProfile");
        break;
      default:
        showCustomAlert("🚧 Próximamente", `${item.title} estará disponible pronto`);
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", backgroundColor: "#8B0000" }}>
        <ActivityIndicator size="large" color="#FFD700" />
      </View>
    );
  }

  const userName = userProfile?.nombre_completo ?? "Usuario";
  const casinoID = userProfile?.casino_id ?? "---";
  const userEmail = userProfile?.email ?? "";

  return (
    <View style={styles.container}>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* INFO PERFIL */}
        <View style={styles.profileSection}>
          <View style={styles.avatarContainer}>
            <Image
              source={require("../assets/logologin.png")}
              style={styles.avatar}
            />
            <View style={styles.levelBadge}>
              <Ionicons name="diamond" size={16} color="#8B0000" />
              <Text style={styles.levelText}>Oro</Text>
            </View>
          </View>

          <Text style={styles.userName}>{userName}</Text>
          
          {/* ID COPIABLE - NUEVO */}
          <TouchableOpacity 
            style={styles.idContainer}
            onPress={() => copyToClipboard(casinoID)}
          >
            <Text style={styles.userEmail}>ID: {casinoID}</Text>
            <Ionicons name="copy-outline" size={14} color="#FFD700" style={styles.copyIcon} />
          </TouchableOpacity>
          
          <Text style={styles.userEmail}>{userEmail}</Text>

          <View style={styles.verificationStatus}>
            <Ionicons
              name={fingerEnabled ? "checkmark-circle" : "alert-circle"}
              size={20}
              color={fingerEnabled ? "#32CD32" : "#FFD700"}
            />
            <Text
              style={[
                styles.statusText,
                { color: fingerEnabled ? "#32CD32" : "#FFD700" },
              ]}
            >
              {fingerEnabled ? "Verificado ✅" : "Pendiente ❌"}
            </Text>
          </View>

          {/* Saldo Principal */}
          <View style={styles.mainBalance}>
            <Text style={styles.balanceLabel}>SALDO ACTUAL</Text>
            <Text style={styles.balanceAmount}>{manekiCoins.toLocaleString()} MC</Text>
            <View style={styles.balanceActions}>
              <TouchableOpacity 
                style={styles.balanceButton}
                onPress={() => navigation.navigate('Transferir')}
              >
                <Ionicons name="add-circle" size={16} color="#000" />
                <Text style={styles.balanceButtonText}>RECARGAR</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.balanceButton}
                onPress={handleDailyBonus}
              >
                <Ionicons name="gift" size={16} color="#000" />
                <Text style={styles.balanceButtonText}>BONO</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Estadísticas */}
          <View style={styles.statsContainer}>
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{manekiCoins.toLocaleString()}</Text>
              <Text style={styles.statLabel}>Maneki Coins</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{gamesPlayed}</Text>
              <Text style={styles.statLabel}>Juegos</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statNumber}>{totalDeposits}</Text>
              <Text style={styles.statLabel}>Recargas</Text>
            </View>
          </View>
        </View>

        {/* RECARGAS RÁPIDAS */}
        <View style={styles.quickDepositSection}>
          <Text style={styles.sectionTitle}>RECARGAS RÁPIDAS</Text>
          <View style={styles.quickDepositGrid}>
            <TouchableOpacity 
              style={styles.quickDepositButton}
              onPress={() => handleQuickDeposit(1000)}
            >
              <Ionicons name="add" size={20} color="#FFD700" />
              <Text style={styles.quickDepositText}>1,000</Text>
              <Text style={styles.quickDepositSubtext}>MC</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.quickDepositButton}
              onPress={() => handleQuickDeposit(5000)}
            >
              <Ionicons name="add" size={20} color="#FFD700" />
              <Text style={styles.quickDepositText}>5,000</Text>
              <Text style={styles.quickDepositSubtext}>MC</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.quickDepositButton}
              onPress={() => handleQuickDeposit(10000)}
            >
              <Ionicons name="add" size={20} color="#FFD700" />
              <Text style={styles.quickDepositText}>10,000</Text>
              <Text style={styles.quickDepositSubtext}>MC</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* VERIFICACIÓN - SOLO HUELLA DIGITAL */}
        <View style={styles.verificationSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Verificación de Identidad</Text>
            <Text style={styles.progressText}>
              {verificationSteps.filter((s) => s.completed).length}/
              {verificationSteps.length} completados
            </Text>
          </View>

          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                {
                  width: `${
                    (verificationSteps.filter((s) => s.completed).length /
                      verificationSteps.length) *
                    100
                  }%`,
                },
              ]}
            />
          </View>

          {verificationSteps.map((step, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.verificationStep,
                step.completed && styles.verificationStepCompleted,
              ]}
              onPress={() => handleVerificationPress(step)}
            >
              <View style={styles.stepLeft}>
                <View
                  style={[
                    styles.stepIconContainer,
                    step.completed && styles.stepIconCompleted,
                  ]}
                >
                  <Ionicons
                    name={step.icon}
                    size={20}
                    color={step.completed ? "#fff" : "#FFD700"}
                  />
                </View>
                <View style={styles.stepInfo}>
                  <Text style={styles.stepTitle}>{step.title}</Text>
                  <Text style={styles.stepDescription}>{step.description}</Text>
                </View>
              </View>
              <Ionicons 
                name="chevron-forward" 
                size={22} 
                color={step.completed ? "#32CD32" : "#FFD700"} 
              />
            </TouchableOpacity>
          ))}
        </View>

        {/* MENÚ */}
        <View style={styles.menuSection}>
          {menuOptions.map((item, i) => (
            <TouchableOpacity
              key={i}
              style={styles.menuItem}
              onPress={() => handleMenuPress(item)}
            >
              <View style={styles.menuLeft}>
                <View style={[
                  styles.menuIconContainer,
                  item.screen === 'DailyBonus' && styles.bonusIconContainer
                ]}>
                  <Ionicons 
                    name={item.icon} 
                    size={22} 
                    color={item.screen === 'DailyBonus' ? "#000" : "#FFD700"} 
                  />
                </View>
                <View>
                  <Text style={styles.menuText}>{item.title}</Text>
                  {item.screen === 'DailyBonus' && (
                    <Text style={styles.menuSubtext}>+1,000 MC gratis</Text>
                  )}
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#FFD700" />
            </TouchableOpacity>
          ))}
        </View>

        {/* INFORMACIÓN DEL USUARIO */}
        <View style={styles.infoSection}>
          <View style={styles.infoItem}>
            <Ionicons name="calendar" size={16} color="#FFD700" />
            <Text style={styles.infoText}>
              Miembro desde: {userProfile?.fecha_creacion ? new Date(userProfile.fecha_creacion).toLocaleDateString('es-ES') : new Date().toLocaleDateString('es-ES')}
            </Text>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="shield-checkmark" size={16} color="#FFD700" />
            <Text style={styles.infoText}>Cuenta verificada</Text>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="diamond" size={16} color="#FFD700" />
            <Text style={styles.infoText}>Nivel: Oro</Text>
          </View>
        </View>
      </ScrollView>

      {/* MODAL MEJORADO - MISMO DISEÑO QUE EDITPROFILE */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[
            styles.modalContainer,
            {
              backgroundColor: modalData.type === 'error' ? '#8B0000' : 
                              modalData.type === 'warning' ? '#8B7500' : 
                              modalData.type === 'success' ? '#006400' : '#800000',
              borderColor: modalData.type === 'error' ? '#FF6B6B' : 
                          modalData.type === 'warning' ? '#FFD700' : 
                          modalData.type === 'success' ? '#32CD32' : '#FFD700'
            }
          ]}>
            <View style={styles.modalHeader}>
              <Ionicons 
                name={
                  modalData.type === 'error' ? 'close-circle' : 
                  modalData.type === 'warning' ? 'warning' : 
                  modalData.type === 'success' ? 'checkmark-circle' : 'information-circle'
                } 
                size={50} 
                color="#FFD700" 
              />
              <Text style={styles.modalTitle}>{modalData.title}</Text>
            </View>
            
            <Text style={styles.modalMessage}>{modalData.message}</Text>
            
            <View style={styles.modalButtonsContainer}>
              {(modalData.twoButtons || modalData.type === 'warning' || modalData.type === 'error') && (
                <TouchableOpacity 
                  style={[styles.modalButton, styles.modalButtonCancel]}
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={styles.modalButtonText}>Cancelar</Text>
                </TouchableOpacity>
              )}
              
              <TouchableOpacity 
                style={[
                  styles.modalButton,
                  modalData.type === 'success' ? styles.modalButtonSuccess :
                  modalData.type === 'warning' ? styles.modalButtonWarning :
                  modalData.type === 'error' ? styles.modalButtonError :
                  styles.modalButtonInfo
                ]}
                onPress={() => {
                  setModalVisible(false);
                  if (modalData.onConfirm) {
                    modalData.onConfirm();
                  }
                }}
              >
                <Text style={styles.modalButtonText}>
                  {modalData.twoButtons ? 'Sí, Cerrar Sesión' : 
                  modalData.type === 'warning' ? 'Sí, Cancelar' : 'OK'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: "#8B0000" 
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 15,
    paddingTop: 40,
    paddingBottom: 10,
    backgroundColor: "#800000",
  },
  headerTitle: { 
    color: "#fff", 
    fontSize: 20, 
    fontWeight: "bold" 
  },
  backButton: { 
    padding: 5 
  },
  placeholder: { 
    width: 32 
  },
  profileSection: {
    alignItems: "center",
    padding: 20,
    backgroundColor: "#800000",
    margin: 15,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: "#FFD700",
  },
  avatarContainer: {
    position: "relative",
    marginBottom: 15,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: "#FFD700",
  },
  levelBadge: {
    position: "absolute",
    bottom: -5,
    right: -5,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: "#FFD700",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#8B0000",
    gap: 4,
  },
  levelText: {
    color: "#8B0000",
    fontSize: 12,
    fontWeight: "bold",
  },
  userName: {
    color: "#FFD700",
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 5,
    textAlign: 'center',
  },
  // NUEVO: Estilos para el ID copiable
  idContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: '#8B0000',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  userEmail: {
    color: "#fff",
    fontSize: 16,
    opacity: 0.8,
    textAlign: 'center',
  },
  copyIcon: {
    marginLeft: 8,
  },
  verificationStatus: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#8B0000",
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 15,
  },
  statusText: { 
    fontSize: 14, 
    fontWeight: "bold", 
    marginLeft: 8 
  },
  mainBalance: {
    backgroundColor: '#8B0000',
    padding: 20,
    borderRadius: 15,
    alignItems: 'center',
    marginBottom: 15,
    width: '100%',
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  balanceLabel: {
    color: '#FFF',
    fontSize: 14,
    marginBottom: 5,
    fontWeight: '600',
  },
  balanceAmount: {
    color: '#FFD700',
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  balanceActions: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  balanceButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFD700',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 25,
    gap: 5,
  },
  balanceButtonText: {
    color: '#000',
    fontSize: 12,
    fontWeight: 'bold',
  },
  statsContainer: {
    flexDirection: "row",
    backgroundColor: "#8B0000",
    padding: 15,
    borderRadius: 12,
    width: "100%",
    justifyContent: "space-around",
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  statItem: { 
    alignItems: "center",
    flex: 1,
  },
  statNumber: { 
    color: "#FFD700", 
    fontSize: 16, 
    fontWeight: "bold",
    marginBottom: 2,
  },
  statLabel: { 
    color: "#fff", 
    fontSize: 11, 
    fontWeight: '500',
  },
  statDivider: {
    width: 1,
    backgroundColor: "#FFD700",
    opacity: 0.5,
  },
  quickDepositSection: {
    margin: 15,
    marginTop: 0,
    backgroundColor: "#800000",
    borderRadius: 15,
    padding: 20,
    borderWidth: 2,
    borderColor: "#FFD700",
  },
  sectionTitle: { 
    color: "#FFD700", 
    fontSize: 18, 
    fontWeight: "bold",
    marginBottom: 15,
  },
  quickDepositGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  quickDepositButton: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#8B0000',
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  quickDepositText: {
    color: '#FFD700',
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 5,
  },
  quickDepositSubtext: {
    color: '#FFF',
    fontSize: 10,
    opacity: 0.8,
  },
  verificationSection: {
    margin: 15,
    backgroundColor: "#800000",
    borderRadius: 15,
    padding: 20,
    borderWidth: 2,
    borderColor: "#FFD700",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  progressText: { 
    color: "#FFD700", 
    fontSize: 14, 
    fontWeight: "bold" 
  },
  progressBar: {
    height: 8,
    backgroundColor: "#8B0000",
    borderRadius: 4,
    overflow: "hidden",
    marginBottom: 15,
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#32CD32",
    borderRadius: 4,
  },
  verificationStep: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 15,
    backgroundColor: "#8B0000",
    borderRadius: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#FFD700",
  },
  verificationStepCompleted: {
    backgroundColor: "#228B22",
  },
  stepLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  stepIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#800000",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    borderWidth: 2,
    borderColor: "#FFD700",
  },
  stepIconCompleted: {
    backgroundColor: "#32CD32",
    borderColor: "#32CD32",
  },
  stepInfo: { 
    flex: 1 
  },
  stepTitle: { 
    color: "#FFD700", 
    fontSize: 16, 
    fontWeight: "bold", 
    marginBottom: 4 
  },
  stepDescription: { 
    color: "#fff", 
    fontSize: 12, 
    opacity: 0.8 
  },
  menuSection: {
    margin: 15,
    backgroundColor: "#800000",
    borderRadius: 15,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "#FFD700",
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: "#8B0000",
  },
  menuLeft: { 
    flexDirection: "row", 
    alignItems: "center",
    flex: 1,
  },
  menuIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#8B0000',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  bonusIconContainer: {
    backgroundColor: '#FFD700',
  },
  menuText: { 
    color: "#fff", 
    fontSize: 16, 
    fontWeight: "500" 
  },
  menuSubtext: {
    color: '#FFD700',
    fontSize: 11,
    marginTop: 2,
  },
  infoSection: {
    margin: 15,
    backgroundColor: "#800000",
    borderRadius: 15,
    padding: 15,
    borderWidth: 2,
    borderColor: "#FFD700",
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    gap: 10,
  },
  infoText: {
    color: '#FFF',
    fontSize: 14,
    opacity: 0.9,
  },
  // ✅ ESTILOS ACTUALIZADOS PARA EL MODAL - BOTONES MÁS PEQUEÑOS
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    padding: 20,
  },
  modalContainer: {
    width: '85%',
    padding: 25,
    borderRadius: 20,
    alignItems: 'center',
    borderWidth: 3,
    shadowColor: '#FFD700',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 20,
    elevation: 15,
  },
  modalHeader: {
    alignItems: 'center',
    marginBottom: 15,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFD700',
    marginTop: 10,
    textAlign: 'center',
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 5,
  },
  modalMessage: {
    fontSize: 15,
    color: '#FFF',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
    fontWeight: '500',
  },
  modalButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    width: '100%',
    gap: 8,
  },
  modalButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#FFD700',
    minWidth: 80,
    alignItems: 'center',
  },
  modalButtonCancel: {
    backgroundColor: '#8B0000',
  },
  modalButtonSuccess: {
    backgroundColor: '#006400',
  },
  modalButtonWarning: {
    backgroundColor: '#8B7500',
  },
  modalButtonError: {
    backgroundColor: '#8B0000',
  },
  modalButtonInfo: {
    backgroundColor: '#800000',
  },
  modalButtonText: {
    color: '#FFD700',
    fontWeight: 'bold',
    fontSize: 14,
    textAlign: 'center',
  },
});