// src/games/roulette/AmericanRoulette.js
import React, { useRef, useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Easing,
  Vibration,
  Alert,
  ScrollView,
  SafeAreaView,
  Modal,
  Dimensions
} from "react-native";
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, G, Text as SvgText, Path } from "react-native-svg";
import { useCoins } from '../../context/CoinsContext';

const { width: screenWidth } = Dimensions.get('window');

// Orden corregido de ruleta americana
const SEGMENTS = [
  { num: 0, color: "green" },
  { num: 28, color: "black" }, { num: 9, color: "red" },
  { num: 26, color: "black" }, { num: 30, color: "red" },
  { num: 11, color: "black" }, { num: 7, color: "red" },
  { num: 20, color: "black" }, { num: 32, color: "red" },
  { num: 17, color: "black" }, { num: 5, color: "red" },
  { num: 22, color: "black" }, { num: 34, color: "red" },
  { num: 15, color: "black" }, { num: 3, color: "red" },
  { num: 24, color: "black" }, { num: 36, color: "red" },
  { num: 13, color: "black" }, { num: 1, color: "red" },
  { num: "00", color: "green" },
  { num: 27, color: "red" }, { num: 10, color: "black" },
  { num: 25, color: "red" }, { num: 29, color: "black" },
  { num: 12, color: "red" }, { num: 8, color: "black" },
  { num: 19, color: "red" }, { num: 31, color: "black" },
  { num: 18, color: "red" }, { num: 6, color: "black" },
  { num: 21, color: "red" }, { num: 33, color: "black" },
  { num: 16, color: "red" }, { num: 4, color: "black" },
  { num: 23, color: "red" }, { num: 35, color: "black" },
  { num: 14, color: "red" }, { num: 2, color: "black" },
];

// Tipos de apuesta
const BET_TYPES = {
  RED: { 
    type: 'RED', 
    label: 'Rojo', 
    multiplier: 1, 
    numbers: [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36],
    category: 'simple'
  },
  BLACK: { 
    type: 'BLACK', 
    label: 'Negro', 
    multiplier: 1, 
    numbers: [2, 4, 6, 8, 10, 11, 13, 15, 17, 20, 22, 24, 26, 28, 29, 31, 33, 35],
    category: 'simple'
  },
  EVEN: { 
    type: 'EVEN', 
    label: 'Par', 
    multiplier: 1, 
    numbers: [2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 36],
    category: 'simple'
  },
  ODD: { 
    type: 'ODD', 
    label: 'Impar', 
    multiplier: 1, 
    numbers: [1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 31, 33, 35],
    category: 'simple'
  },
  LOW: { 
    type: 'LOW', 
    label: '1-18', 
    multiplier: 1, 
    numbers: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18],
    category: 'simple'
  },
  HIGH: { 
    type: 'HIGH', 
    label: '19-36', 
    multiplier: 1, 
    numbers: [19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36],
    category: 'simple'
  },
  DOZEN_FIRST: { 
    type: 'DOZEN_FIRST', 
    label: '1ra 12', 
    multiplier: 2, 
    numbers: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    category: 'dozen'
  },
  DOZEN_SECOND: { 
    type: 'DOZEN_SECOND', 
    label: '2da 12', 
    multiplier: 2, 
    numbers: [13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24],
    category: 'dozen'
  },
  DOZEN_THIRD: { 
    type: 'DOZEN_THIRD', 
    label: '3ra 12', 
    multiplier: 2, 
    numbers: [25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36],
    category: 'dozen'
  },
  COLUMN_FIRST: { 
    type: 'COLUMN_FIRST', 
    label: 'Col 1', 
    multiplier: 2, 
    numbers: [1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34],
    category: 'column'
  },
  COLUMN_SECOND: { 
    type: 'COLUMN_SECOND', 
    label: 'Col 2', 
    multiplier: 2, 
    numbers: [2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35],
    category: 'column'
  },
  COLUMN_THIRD: { 
    type: 'COLUMN_THIRD', 
    label: 'Col 3', 
    multiplier: 2, 
    numbers: [3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36],
    category: 'column'
  },
  ZERO: { 
    type: 'ZERO', 
    label: '0', 
    multiplier: 35, 
    numbers: [0],
    category: 'green'
  },
  DOUBLE_ZERO: { 
    type: 'DOUBLE_ZERO', 
    label: '00', 
    multiplier: 35, 
    numbers: ['00'],
    category: 'green'
  },
  GREEN_BOTH: { 
    type: 'GREEN_BOTH', 
    label: '0/00', 
    multiplier: 17, 
    numbers: [0, '00'],
    category: 'green'
  },
  STRAIGHT: { 
    type: 'STRAIGHT', 
    label: 'Pleno', 
    multiplier: 35, 
    numbers: [],
    category: 'straight'
  }
};

const BET_GROUPS = {
  simple: [
    BET_TYPES.RED, BET_TYPES.BLACK, BET_TYPES.EVEN, BET_TYPES.ODD, BET_TYPES.LOW, BET_TYPES.HIGH
  ],
  dozen: [
    BET_TYPES.DOZEN_FIRST, BET_TYPES.DOZEN_SECOND, BET_TYPES.DOZEN_THIRD
  ],
  column: [
    BET_TYPES.COLUMN_FIRST, BET_TYPES.COLUMN_SECOND, BET_TYPES.COLUMN_THIRD
  ],
  green: [
    BET_TYPES.ZERO, BET_TYPES.DOUBLE_ZERO, BET_TYPES.GREEN_BOTH
  ]
};

export default function AmericanRoulette({ navigation }) {
  const { manekiCoins, subtractCoins, addCoins, canAfford } = useCoins();

  const [bet, setBet] = useState(0);
  const [betType, setBetType] = useState(null);
  const [selectedNumber, setSelectedNumber] = useState(null);
  const [betHistory, setBetHistory] = useState([]);
  const [showNumberModal, setShowNumberModal] = useState(false);
  
  const wheel = useRef(new Animated.Value(0)).current;
  const ball = useRef(new Animated.Value(0)).current;
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState(null);
  const [showResult, setShowResult] = useState(false);
  const [winAmount, setWinAmount] = useState(0);

  // Tamaños fijos para mejor control
  const wheelSize = Math.min(screenWidth - 40, 320);
  const center = wheelSize / 2;
  const wheelRadius = wheelSize / 2 - 10;
  const ballRadius = 8;
  const ballTrackRadius = wheelRadius - 15; // Radio de la pista de la bola
  const sliceDeg = 360 / SEGMENTS.length;

  useEffect(() => {
    if (result) {
      setShowResult(true);
      const timer = setTimeout(() => {
        setShowResult(false);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [result]);

  const arcPath = (startAngle, endAngle) => {
    const sA = startAngle - Math.PI / 2;
    const eA = endAngle - Math.PI / 2;
    const x1 = center + wheelRadius * Math.cos(sA);
    const y1 = center + wheelRadius * Math.sin(sA);
    const x2 = center + wheelRadius * Math.cos(eA);
    const y2 = center + wheelRadius * Math.sin(eA);
    return `M ${center} ${center} L ${x1} ${y1} A ${wheelRadius} ${wheelRadius} 0 0 1 ${x2} ${y2} Z`;
  };

  const placeBet = (amount, type, number = null) => {
    if (spinning) {
      Alert.alert("Espera", "La ruleta está girando");
      return;
    }

    if (!canAfford(amount)) {
      Alert.alert("Fondos insuficientes", `No tienes suficientes Maneki Coins para apostar ${amount}`);
      return;
    }

    try {
      let betDescription = `Apuesta - ${BET_TYPES[type]?.label}`;
      if (number !== null) {
        betDescription += ` (Número ${number})`;
      }
      
      subtractCoins(amount, betDescription);
      setBet(amount);
      setBetType(type);
      setSelectedNumber(number);
      Vibration.vibrate(50);
    } catch (error) {
      Alert.alert("Error", error.message);
    }
  };

  const placeStraightBet = (number) => {
    setShowNumberModal(false);
    placeBet(10, 'STRAIGHT', number);
  };

  const clearBet = () => {
    if (!spinning && bet > 0) {
      addCoins(bet, "Apuesta cancelada");
      setBet(0);
      setBetType(null);
      setSelectedNumber(null);
    }
  };

  const calculateWin = (winningNumber, winningColor, currentBet, currentBetType, currentSelectedNumber) => {
    if (!currentBetType || currentBet === 0) return 0;

    const betConfig = BET_TYPES[currentBetType];
    if (!betConfig) return 0;

    if (currentBetType === 'STRAIGHT' && currentSelectedNumber !== null) {
      return currentSelectedNumber === winningNumber ? currentBet * betConfig.multiplier : 0;
    }

    if (betConfig.numbers.includes(winningNumber)) {
      return currentBet * betConfig.multiplier;
    }
    
    return 0;
  };

  const spin = () => {
    if (spinning || bet === 0 || !betType) return;
    
    setSpinning(true);
    setResult(null);
    setWinAmount(0);

    const winningIndex = Math.floor(Math.random() * SEGMENTS.length);
    const winningSegment = SEGMENTS[winningIndex];
    
    // Cálculos de animación simplificados
    const wheelSpins = 4 + Math.random() * 2;
    const ballSpins = 6 + Math.random() * 2;
    
    const finalWheelDeg = wheelSpins * 360 + (winningIndex * sliceDeg);
    const finalBallDeg = ballSpins * 360 + (winningIndex * sliceDeg);

    wheel.setValue(0);
    ball.setValue(0);

    Animated.parallel([
      Animated.timing(wheel, {
        toValue: finalWheelDeg,
        duration: 5000,
        easing: Easing.bezier(0.2, 0.8, 0.1, 0.9),
        useNativeDriver: true,
      }),
      Animated.timing(ball, {
        toValue: finalBallDeg,
        duration: 4800,
        easing: Easing.bezier(0.1, 0.6, 0.3, 0.95),
        useNativeDriver: true,
      }),
    ]).start(() => {
      const calculatedWinAmount = calculateWin(
        winningSegment.num, 
        winningSegment.color, 
        bet, 
        betType, 
        selectedNumber
      );
      
      setWinAmount(calculatedWinAmount);
      
      if (calculatedWinAmount > 0) {
        addCoins(calculatedWinAmount, `Ganancia - ${winningSegment.num} ${winningSegment.color.toUpperCase()}`);
        Vibration.vibrate([0, 150, 80, 150]);
      }

      setBetHistory(prev => [{
        number: winningSegment.num,
        color: winningSegment.color,
        bet: bet,
        betType: betType,
        selectedNumber: selectedNumber,
        win: calculatedWinAmount,
        timestamp: new Date()
      }, ...prev.slice(0, 5)]);

      setResult(winningSegment);
      
      setTimeout(() => {
        setBet(0);
        setBetType(null);
        setSelectedNumber(null);
        setSpinning(false);
      }, 3000);
    });
  };

  const wheelRot = wheel.interpolate({
    inputRange: [0, 360],
    outputRange: ["0deg", "360deg"],
  });

  const ballRot = ball.interpolate({
    inputRange: [0, 360],
    outputRange: ["0deg", "360deg"],
  });

  // Calcular posición de la bola
  const ballPosition = ball.interpolate({
    inputRange: [0, 360],
    outputRange: ['0deg', '360deg']
  });

  const getBallStyle = () => {
    const ballAngle = ball.interpolate({
      inputRange: [0, 360],
      outputRange: ['0deg', '360deg']
    });

    return {
      transform: [
        { rotate: ballAngle },
        { translateX: ballTrackRadius }
      ]
    };
  };

  const getBetColor = (type) => {
    const colors = {
      'RED': '#FF4444',
      'BLACK': '#2C2C2C',
      'EVEN': '#4A90E2',
      'ODD': '#E2A44A',
      'LOW': '#9B59B6',
      'HIGH': '#E74C3C',
      'DOZEN_FIRST': '#27AE60',
      'DOZEN_SECOND': '#F39C12',
      'DOZEN_THIRD': '#8E44AD',
      'COLUMN_FIRST': '#16A085',
      'COLUMN_SECOND': '#D35400',
      'COLUMN_THIRD': '#2C3E50',
      'ZERO': '#00AA00',
      'DOUBLE_ZERO': '#00AA00',
      'GREEN_BOTH': '#00AA00'
    };
    return colors[type] || '#333';
  };

  const getResultMessage = () => {
    if (!result) return '';
    
    if (winAmount > 0) {
      return `¡GANASTE ${winAmount} coins! 🎉`;
    } else {
      return 'No ganaste esta vez 😢';
    }
  };

  const getBetDisplayText = () => {
    if (!betType) return 'Selecciona una apuesta';
    
    const betConfig = BET_TYPES[betType];
    if (!betConfig) return 'Apuesta desconocida';
    
    let displayText = betConfig.label;
    if (selectedNumber !== null) {
      displayText = `Número ${selectedNumber}`;
    }
    displayText += ` (x${betConfig.multiplier})`;
    
    return displayText;
  };

  const NumberSelectionModal = () => (
    <Modal
      visible={showNumberModal}
      transparent={true}
      animationType="slide"
      onRequestClose={() => setShowNumberModal(false)}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Selecciona un número</Text>
          <Text style={styles.modalSubtitle}>0-36 | Pago: 35x1</Text>
          <View style={styles.numberGrid}>
            {[...Array(37).keys()].map(num => (
              <TouchableOpacity
                key={num}
                style={[
                  styles.numberButton,
                  selectedNumber === num && styles.selectedNumberButton
                ]}
                onPress={() => placeStraightBet(num)}
              >
                <Text style={[
                  styles.numberText,
                  selectedNumber === num && styles.selectedNumberText
                ]}>
                  {num}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => setShowNumberModal(false)}
          >
            <Text style={styles.closeButtonText}>Cerrar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity 
            onPress={() => navigation.goBack()} 
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color="#FFD700" />
          </TouchableOpacity>
          <View style={styles.coinsContainer}>
            <Text style={styles.coins}>💰 {manekiCoins.toLocaleString()} Maneki Coins</Text>
          </View>
        </View>

        <Text style={styles.title}>🎡 Ruleta Americana</Text>

        {/* Información de apuesta actual */}
        <View style={styles.currentBetContainer}>
          <Text style={styles.currentBetText}>Apuesta actual: <Text style={styles.betAmount}>{bet} coins</Text></Text>
          <Text style={styles.betTypeText}>{getBetDisplayText()}</Text>
          {bet > 0 && !spinning && (
            <TouchableOpacity style={styles.clearBetButton} onPress={clearBet}>
              <Text style={styles.clearBetText}>❌ Cancelar</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Selector de cantidad */}
        <View style={styles.betAmountContainer}>
          <Text style={styles.betAmountTitle}>CANTIDAD DE APUESTA</Text>
          <View style={styles.betAmountButtons}>
            {[10, 50, 100].map(amount => (
              <TouchableOpacity
                key={amount}
                style={[
                  styles.betAmountButton,
                  bet === amount && styles.selectedBetAmount
                ]}
                onPress={() => betType && placeBet(amount, betType, selectedNumber)}
                disabled={!betType || spinning || !canAfford(amount)}
              >
                <Text style={[
                  styles.betAmountText,
                  (!canAfford(amount) || !betType || spinning) && styles.disabledText
                ]}>
                  {amount}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Ruleta - VERSIÓN SIMPLIFICADA Y CORREGIDA */}
        <View style={[styles.wheelOuterContainer, { width: wheelSize, height: wheelSize }]}>
          {/* Contenedor de la ruleta SVG */}
          <Animated.View 
            style={[
              styles.wheelContainer, 
              { 
                width: wheelSize, 
                height: wheelSize,
                transform: [{ rotate: wheelRot }] 
              }
            ]}
          >
            <Svg width={wheelSize} height={wheelSize}>
              <Circle cx={center} cy={center} r={wheelRadius} fill="#1a1a1a" />
              <G>
                {SEGMENTS.map((seg, i) => {
                  const startAngle = (i * 2 * Math.PI) / SEGMENTS.length;
                  const endAngle = ((i + 1) * 2 * Math.PI) / SEGMENTS.length;
                  return (
                    <Path
                      key={`slice-${i}`}
                      d={arcPath(startAngle, endAngle)}
                      fill={seg.color === 'red' ? '#FF4444' : seg.color === 'black' ? '#2C2C2C' : '#00AA00'}
                      stroke="#111"
                      strokeWidth={1}
                    />
                  );
                })}
              </G>
              <G>
                {SEGMENTS.map((seg, i) => {
                  const angle = (i * 2 * Math.PI) / SEGMENTS.length - Math.PI / 2;
                  const textRadius = wheelRadius - 20;
                  const x = center + textRadius * Math.cos(angle);
                  const y = center + textRadius * Math.sin(angle);
                  return (
                    <SvgText
                      key={`num-${i}`}
                      x={x}
                      y={y}
                      fontSize={14}
                      fontWeight="bold"
                      fill="#fff"
                      textAnchor="middle"
                      alignmentBaseline="middle"
                    >
                      {seg.num}
                    </SvgText>
                  );
                })}
              </G>
              <Circle cx={center} cy={center} r={8} fill="#FFD700" stroke="#000" strokeWidth={2} />
            </Svg>
          </Animated.View>

          {/* BOLA - POSICIÓN ABSOLUTA SIMPLIFICADA */}
          <Animated.View 
            style={[
              styles.ball,
              {
                transform: [
                  { rotate: ballRot },
                  { translateX: ballTrackRadius }
                ]
              }
            ]}
          />

          {/* Puntero fijo */}
          <View style={styles.pointer} />
        </View>

        {/* Botón de girar */}
        <TouchableOpacity
          style={[
            styles.spinButton, 
            (spinning || bet === 0 || !betType) && styles.disabledButton
          ]}
          disabled={spinning || bet === 0 || !betType}
          onPress={spin}
        >
          <Text style={styles.spinButtonText}>
            {spinning ? "🎰 GIRANDO..." : "🎯 GIRAR RULETA"}
          </Text>
        </TouchableOpacity>

        {/* Resto del componente igual... */}
        <View style={styles.betsContainer}>
          <Text style={styles.betGroupTitle}>APUESTAS SIMPLES (x1)</Text>
          <View style={styles.betRow}>
            {BET_GROUPS.simple.slice(0, 3).map(betType => (
              <TouchableOpacity 
                key={betType.type}
                style={[
                  styles.betButton,
                  { backgroundColor: getBetColor(betType.type) }
                ]}
                onPress={() => placeBet(10, betType.type)}
                disabled={spinning}
              >
                <Text style={styles.betButtonText}>{betType.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.betRow}>
            {BET_GROUPS.simple.slice(3, 6).map(betType => (
              <TouchableOpacity 
                key={betType.type}
                style={[
                  styles.betButton,
                  { backgroundColor: getBetColor(betType.type) }
                ]}
                onPress={() => placeBet(10, betType.type)}
                disabled={spinning}
              >
                <Text style={styles.betButtonText}>{betType.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.betGroupTitle}>DOCENAS Y COLUMNAS (x2)</Text>
          <View style={styles.betRow}>
            {BET_GROUPS.dozen.map(betType => (
              <TouchableOpacity 
                key={betType.type}
                style={[
                  styles.betButton,
                  { backgroundColor: getBetColor(betType.type) }
                ]}
                onPress={() => placeBet(10, betType.type)}
                disabled={spinning}
              >
                <Text style={styles.betButtonText}>{betType.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.betRow}>
            {BET_GROUPS.column.map(betType => (
              <TouchableOpacity 
                key={betType.type}
                style={[
                  styles.betButton,
                  { backgroundColor: getBetColor(betType.type) }
                ]}
                onPress={() => placeBet(10, betType.type)}
                disabled={spinning}
              >
                <Text style={styles.betButtonText}>{betType.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.betGroupTitle}>APUESTAS ESPECIALES</Text>
          <View style={styles.betRow}>
            {BET_GROUPS.green.map(betType => (
              <TouchableOpacity 
                key={betType.type}
                style={[
                  styles.betButton,
                  { backgroundColor: getBetColor(betType.type) }
                ]}
                onPress={() => placeBet(10, betType.type)}
                disabled={spinning}
              >
                <Text style={styles.betButtonText}>{betType.label} x{betType.multiplier}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity 
              style={[
                styles.betButton,
                { backgroundColor: '#8B4513' }
              ]}
              onPress={() => setShowNumberModal(true)}
              disabled={spinning}
            >
              <Text style={styles.betButtonText}>Pleno x35</Text>
            </TouchableOpacity>
          </View>
        </View>

        {showResult && result && (
          <View style={styles.resultContainer}>
            <Text style={styles.resultNumber}>
              RESULTADO: <Text style={{ 
                color: result.color === 'red' ? '#FF4444' : result.color === 'black' ? '#FFF' : '#00FF00', 
                fontWeight: 'bold' 
              }}>
                {result.num} {result.color.toUpperCase()}
              </Text>
            </Text>
            <Text style={[
              styles.resultMessage,
              winAmount > 0 ? styles.winText : styles.loseText
            ]}>
              {getResultMessage()}
            </Text>
            {winAmount > 0 && (
              <Text style={styles.winAmount}>+{winAmount} coins 🎊</Text>
            )}
          </View>
        )}

        {betHistory.length > 0 && (
          <View style={styles.historyContainer}>
            <Text style={styles.historyTitle}>ÚLTIMOS RESULTADOS</Text>
            <View style={styles.historyList}>
              {betHistory.slice(0, 5).map((item, index) => (
                <View key={index} style={styles.historyItem}>
                  <Text style={[
                    styles.historyNumber,
                    { 
                      color: item.color === 'red' ? '#FF4444' : 
                             item.color === 'black' ? '#FFF' : '#00FF00',
                      backgroundColor: item.color === 'black' ? '#333' : 'transparent',
                      paddingHorizontal: item.color === 'black' ? 6 : 0,
                      borderRadius: item.color === 'black' ? 4 : 0
                    }
                  ]}>
                    {item.number}
                  </Text>
                  <Text style={styles.historyBet}>{item.bet}💰</Text>
                  {item.win > 0 && (
                    <Text style={styles.historyWin}>+{item.win}</Text>
                  )}
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>

      <NumberSelectionModal />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#000",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 30,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '95%',
    marginBottom: 15,
  },
  backButton: {
    padding: 8,
  },
  coinsContainer: {
    backgroundColor: '#1a1a1a',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  coins: {
    color: "#FFD700",
    fontSize: 16,
    fontWeight: "bold",
  },
  title: {
    color: "#FFD700",
    fontSize: 26,
    fontWeight: "bold",
    marginBottom: 15,
    textAlign: 'center',
  },
  currentBetContainer: {
    backgroundColor: '#1a1a1a',
    padding: 15,
    borderRadius: 12,
    width: '95%',
    alignItems: 'center',
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#333',
  },
  currentBetText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  betAmount: {
    color: '#FFD700',
  },
  betTypeText: {
    color: '#FFD700',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  clearBetButton: {
    backgroundColor: '#333',
    paddingHorizontal: 15,
    paddingVertical: 6,
    borderRadius: 8,
  },
  clearBetText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  betAmountContainer: {
    width: '95%',
    backgroundColor: '#1a1a1a',
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#333',
  },
  betAmountTitle: {
    color: '#FFD700',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  betAmountButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  betAmountButton: {
    flex: 1,
    backgroundColor: '#333',
    paddingVertical: 10,
    marginHorizontal: 5,
    borderRadius: 8,
    alignItems: 'center',
  },
  selectedBetAmount: {
    backgroundColor: '#FFD700',
  },
  betAmountText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  disabledText: {
    color: '#666',
  },
  // ESTILOS CORREGIDOS PARA LA BOLA
  wheelOuterContainer: {
    position: 'relative',
    marginBottom: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wheelContainer: {
    position: 'absolute',
  },
  ball: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    top: '50%',
    left: '50%',
    marginLeft: -8,
    marginTop: -8,
    elevation: 10,
    shadowColor: "#FFD700",
    shadowOpacity: 0.8,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    zIndex: 15,
  },
  pointer: {
    position: 'absolute',
    top: 5,
    left: '50%',
    marginLeft: -10,
    width: 0,
    height: 0,
    borderLeftWidth: 10,
    borderRightWidth: 10,
    borderBottomWidth: 16,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor: "#FFD700",
    zIndex: 20,
  },
  spinButton: {
    backgroundColor: "#FFD700",
    paddingVertical: 16,
    paddingHorizontal: 50,
    borderRadius: 25,
    marginBottom: 20,
    shadowColor: "#FFD700",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  disabledButton: {
    backgroundColor: "#444",
    shadowColor: "#000",
  },
  spinButtonText: {
    color: "#000",
    fontWeight: "bold",
    fontSize: 18,
  },
  betsContainer: {
    width: '95%',
    backgroundColor: '#1a1a1a',
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#333',
  },
  betGroupTitle: {
    color: '#FFD700',
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 10,
    marginBottom: 8,
    textAlign: 'center',
  },
  betRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  betButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    marginHorizontal: 3,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.9,
  },
  betButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 12,
    textAlign: 'center',
  },
  resultContainer: {
    padding: 20,
    backgroundColor: '#1a1a1a',
    borderRadius: 15,
    width: '95%',
    alignItems: 'center',
    marginBottom: 15,
    borderWidth: 2,
    borderColor: '#FFD700',
  },
  resultNumber: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  resultMessage: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 5,
  },
  winText: {
    color: '#00FF00',
  },
  loseText: {
    color: '#FF4444',
  },
  winAmount: {
    color: '#00FF00',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 5,
  },
  historyContainer: {
    width: '95%',
    backgroundColor: '#1a1a1a',
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#333',
  },
  historyTitle: {
    color: '#FFD700',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  historyList: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    margin: 3,
    borderWidth: 1,
    borderColor: '#444',
  },
  historyNumber: {
    fontSize: 14,
    fontWeight: 'bold',
    marginRight: 8,
  },
  historyBet: {
    color: '#FFF',
    fontSize: 12,
    marginRight: 5,
  },
  historyWin: {
    color: '#00FF00',
    fontSize: 12,
    fontWeight: 'bold',
  },
  bottomSpacer: {
    height: 10,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#1a1a1a',
    padding: 20,
    borderRadius: 15,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    color: '#FFD700',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 5,
  },
  modalSubtitle: {
    color: '#FFF',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
  },
  numberGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginBottom: 20,
  },
  numberButton: {
    width: 45,
    height: 45,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
    margin: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#555',
  },
  selectedNumberButton: {
    backgroundColor: '#FFD700',
    borderColor: '#FFD700',
  },
  numberText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  selectedNumberText: {
    color: '#000',
  },
  closeButton: {
    backgroundColor: '#FF4444',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});