// src/games/roulette/Roulette.js
import React, { useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Easing,
  Dimensions,
  Alert,
  ScrollView
} from "react-native";
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, G, Text as SvgText, Path } from "react-native-svg";
import { useCoins } from '../../context/CoinsContext';

const { width, height } = Dimensions.get('window');

const SEGMENTS = [
  { num: 0, color: "green" },
  { num: 32, color: "red" }, { num: 15, color: "black" },
  { num: 19, color: "red" }, { num: 4, color: "black" },
  { num: 21, color: "red" }, { num: 2, color: "black" },
  { num: 25, color: "red" }, { num: 17, color: "black" },
  { num: 34, color: "red" }, { num: 6, color: "black" },
  { num: 27, color: "red" }, { num: 13, color: "black" },
  { num: 36, color: "red" }, { num: 11, color: "black" },
  { num: 30, color: "red" }, { num: 8, color: "black" },
  { num: 23, color: "red" }, { num: 10, color: "black" },
  { num: 5, color: "red" }, { num: 24, color: "black" },
  { num: 16, color: "red" }, { num: 33, color: "black" },
  { num: 1, color: "red" }, { num: 20, color: "black" },
  { num: 14, color: "red" }, { num: 31, color: "black" },
  { num: 9, color: "red" }, { num: 22, color: "black" },
  { num: 18, color: "red" }, { num: 29, color: "black" },
  { num: 7, color: "red" }, { num: 28, color: "black" },
  { num: 12, color: "red" }, { num: 35, color: "black" },
  { num: 3, color: "red" }, { num: 26, color: "black" },
];

export default function Roulette({ navigation }) {
  const { manekiCoins, subtractCoins, addCoins, canAfford } = useCoins();
  const [currentBet, setCurrentBet] = useState(50);
  const [betType, setBetType] = useState('red');
  const [bets, setBets] = useState([]);
  
  const wheel = useRef(new Animated.Value(0)).current;
  const ball = useRef(new Animated.Value(0)).current;
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState(null);

  const size = Math.min(width * 0.8, 320);
  const cx = size / 2;
  const cy = size / 2;
  const outerR = size * 0.45;
  const ballSize = 14;
  const textR = outerR - 25;
  const sliceRad = (2 * Math.PI) / SEGMENTS.length;
  const sliceDeg = 360 / SEGMENTS.length;

  const chipValues = [10, 50, 100, 500];

  const arcPath = (startAngle, endAngle) => {
    const sA = startAngle - Math.PI / 2;
    const eA = endAngle - Math.PI / 2;
    const x1 = cx + outerR * Math.cos(sA);
    const y1 = cy + outerR * Math.sin(sA);
    const x2 = cx + outerR * Math.cos(eA);
    const y2 = cy + outerR * Math.sin(eA);
    return `M ${cx} ${cy} L ${x1} ${y1} A ${outerR} ${outerR} 0 0 1 ${x2} ${y2} Z`;
  };

  const placeBet = (type) => {
    if (!canAfford(currentBet)) {
      Alert.alert(
        'FONDOS INSUFICIENTES',
        `Necesitas al menos ${currentBet} Maneki Coins para esta apuesta.`,
        [{ text: 'ENTENDIDO' }]
      );
      return;
    }

    try {
      subtractCoins(currentBet, `Ruleta - ${type}`);
      setBets([...bets, { type, amount: currentBet, id: Date.now().toString() }]);
    } catch (error) {
      Alert.alert('ERROR', error.message);
    }
  };

  const getPayoutMultiplier = (type) => {
    const multipliers = {
      'red': 2,
      'black': 2,
      'green': 36,
      'even': 2,
      'odd': 2
    };
    return multipliers[type] || 2;
  };

  const clearBets = () => {
    if (bets.length > 0) {
      const totalReturn = bets.reduce((sum, bet) => sum + bet.amount, 0);
      addCoins(totalReturn, 'Devolución apuestas ruleta');
      setBets([]);
    }
  };

  const spin = () => {
    if (spinning || bets.length === 0) {
      if (bets.length === 0) {
        Alert.alert('SIN APUESTAS', 'Coloca al menos una apuesta antes de girar.');
      }
      return;
    }

    setSpinning(true);
    setResult(null);

    const winningIndex = Math.floor(Math.random() * SEGMENTS.length);
    const wheelSpins = 5 + Math.random() * 3;
    const finalWheelDeg = wheelSpins * 360 + winningIndex * sliceDeg;
    const ballSpins = 7 + Math.random() * 3;
    const finalBallDeg = ballSpins * 360;

    Animated.parallel([
      Animated.timing(wheel, {
        toValue: finalWheelDeg,
        duration: 4000,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(ball, {
        toValue: finalBallDeg,
        duration: 4000,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      const winningSegment = SEGMENTS[winningIndex];
      setResult(winningSegment);
      
      // Calcular ganancias
      let totalWin = 0;

      bets.forEach(bet => {
        let isWinner = false;
        
        if (bet.type === 'red' && winningSegment.color === 'red') {
          isWinner = true;
        } else if (bet.type === 'black' && winningSegment.color === 'black') {
          isWinner = true;
        } else if (bet.type === 'green' && winningSegment.num === 0) {
          isWinner = true;
        } else if (bet.type === 'even' && winningSegment.num !== 0 && winningSegment.num % 2 === 0) {
          isWinner = true;
        } else if (bet.type === 'odd' && winningSegment.num % 2 === 1) {
          isWinner = true;
        }

        if (isWinner) {
          totalWin += bet.amount * getPayoutMultiplier(bet.type);
        }
      });

      if (totalWin > 0) {
        addCoins(totalWin, `Ganancia ruleta - ${winningSegment.num}`);
        Alert.alert(
          '¡GANASTE!',
          `Número: ${winningSegment.num}\nGanancia: ${totalWin} MC`,
          [{ text: 'CONTINUAR' }]
        );
      }

      wheel.setValue(finalWheelDeg % 360);
      ball.setValue(finalBallDeg % 360);
      setSpinning(false);
      setBets([]);
    });
  };

  const wheelRot = wheel.interpolate({
    inputRange: [0, 360],
    outputRange: ["0deg", "360deg"],
  });

  const ballRot = ball.interpolate({
    inputRange: [0, 360],
    outputRange: ["0deg", "-360deg"],
  });

  const totalBetAmount = bets.reduce((sum, bet) => sum + bet.amount, 0);

  return (
    <View style={styles.container}>
      {/* Header Fijo */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#00BFFF" />
        </TouchableOpacity>
        
        <View style={styles.coinsContainer}>
          <Ionicons name="diamond" size={18} color="#00BFFF" />
          <Text style={styles.coins}>{manekiCoins.toLocaleString()} MC</Text>
        </View>

        <View style={styles.betInfo}>
          <Text style={styles.betInfoText}>Apuestas: {bets.length}</Text>
          <Text style={styles.betInfoText}>Total: {totalBetAmount} MC</Text>
        </View>
      </View>

      {/* Contenido Scrollable */}
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={true}
      >
        <Text style={styles.title}>🎡 RULETA EUROPEA</Text>

        {/* Ruleta */}
        <View style={[styles.wheelContainer, { width: size, height: size }]}>
          <View style={[StyleSheet.absoluteFill, styles.wheelBorder]} />
          <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate: wheelRot }] }]}>
            <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
              <Circle cx={cx} cy={cy} r={outerR} fill="#1a1a1a" />
              <G>
                {SEGMENTS.map((seg, i) => (
                  <Path
                    key={`slice-${i}`}
                    d={arcPath(i * sliceRad, (i + 1) * sliceRad)}
                    fill={seg.color}
                    stroke="#111"
                    strokeWidth={1}
                  />
                ))}
              </G>
              <G>
                {SEGMENTS.map((seg, i) => {
                  const ang = (i + 0.5) * sliceRad - Math.PI / 2;
                  const tx = cx + textR * Math.cos(ang);
                  const ty = cy + textR * Math.sin(ang);
                  return (
                    <SvgText
                      key={`num-${i}`}
                      x={tx}
                      y={ty}
                      fontSize="11"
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
              <Circle cx={cx} cy={cy} r={8} fill="#00BFFF" stroke="#FFF" strokeWidth={2} />
            </Svg>
          </Animated.View>
          <Animated.View style={[
            styles.ball, 
            { 
              transform: [{ rotate: ballRot }, { translateY: -(outerR - 10) }] 
            }
          ]} />
          <View style={styles.pointer} />
        </View>

        {/* Resultado */}
        {result && (
          <View style={styles.resultContainer}>
            <Text style={styles.resultText}>
              Resultado: <Text style={[styles.resultNumber, { color: result.color }]}>
                {result.num} {result.color.toUpperCase()}
              </Text>
            </Text>
          </View>
        )}

        {/* Panel de Control */}
        <View style={styles.controlPanel}>
          
          {/* Selector de Valor de Apuesta */}
          <View style={styles.chipContainer}>
            <Text style={styles.sectionTitle}>VALOR DE FICHA</Text>
            <View style={styles.chipsRow}>
              {chipValues.map(value => (
                <TouchableOpacity 
                  key={value}
                  style={[
                    styles.chip,
                    currentBet === value && styles.chipSelected,
                    { backgroundColor: getChipColor(value) }
                  ]}
                  onPress={() => setCurrentBet(value)}
                >
                  <Text style={styles.chipText}>{value}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Apuestas Rápidas */}
          <View style={styles.betButtons}>
            <Text style={styles.sectionTitle}>APOSTAR A:</Text>
            
            <View style={styles.betRow}>
              <TouchableOpacity 
                style={[styles.betButton, { backgroundColor: '#FF6B6B' }]}
                onPress={() => placeBet('red')}
              >
                <Text style={styles.betButtonText}>ROJO</Text>
                <Text style={styles.betMultiplier}>x2</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.betButton, { backgroundColor: '#2C3E50' }]}
                onPress={() => placeBet('black')}
              >
                <Text style={styles.betButtonText}>NEGRO</Text>
                <Text style={styles.betMultiplier}>x2</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.betButton, { backgroundColor: '#27AE60' }]}
                onPress={() => placeBet('green')}
              >
                <Text style={styles.betButtonText}>0</Text>
                <Text style={styles.betMultiplier}>x36</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.betRow}>
              <TouchableOpacity 
                style={[styles.betButton, { backgroundColor: '#3498DB' }]}
                onPress={() => placeBet('even')}
              >
                <Text style={styles.betButtonText}>PAR</Text>
                <Text style={styles.betMultiplier}>x2</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.betButton, { backgroundColor: '#9B59B6' }]}
                onPress={() => placeBet('odd')}
              >
                <Text style={styles.betButtonText}>IMPAR</Text>
                <Text style={styles.betMultiplier}>x2</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Botones de Acción */}
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.actionButton, styles.spinButton, (spinning || bets.length === 0) && styles.disabledButton]}
              onPress={spin}
              disabled={spinning || bets.length === 0}
            >
              <Text style={styles.spinButtonText}>
                {spinning ? "🎡 GIRANDO..." : "🎯 GIRAR RULETA"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionButton, styles.clearButton, (bets.length === 0 || spinning) && styles.disabledButton]}
              onPress={clearBets}
              disabled={bets.length === 0 || spinning}
            >
              <Text style={styles.clearButtonText}>CANCELAR APUESTAS</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Espacio adicional para mejor scroll */}
        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
}

// Función para color de fichas
const getChipColor = (value) => {
  const colors = {
    10: '#FF6B6B',
    50: '#4ECDC4', 
    100: '#45B7D1',
    500: '#96CEB4'
  };
  return colors[value] || '#00BFFF';
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0F0F0F",
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 15,
    backgroundColor: "#0F0F0F",
    borderBottomWidth: 2,
    borderBottomColor: '#00BFFF',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    alignItems: 'center',
    paddingBottom: 30,
  },
  backButton: {
    padding: 8,
  },
  coinsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 191, 255, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#00BFFF',
  },
  coins: {
    color: "#00BFFF",
    fontSize: 16,
    fontWeight: "bold",
    marginLeft: 6,
  },
  betInfo: {
    alignItems: 'flex-end',
  },
  betInfoText: {
    color: '#00BFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    color: "#00BFFF",
    fontSize: 22,
    fontWeight: "bold",
    marginTop: 20,
    marginBottom: 20,
    textAlign: 'center',
  },
  wheelContainer: {
    position: 'relative',
    marginBottom: 20,
  },
  wheelBorder: {
    borderRadius: 1000,
    borderWidth: 6,
    borderColor: "#00BFFF",
    shadowColor: "#00BFFF",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
  },
  ball: {
    position: "absolute",
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#FFFFFF",
    left: '50%',
    top: '50%',
    marginLeft: -7,
    marginTop: -7,
    elevation: 6,
    shadowColor: "#000",
    shadowOpacity: 0.5,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 3,
    zIndex: 15,
  },
  pointer: {
    position: "absolute",
    top: -5,
    left: '50%',
    marginLeft: -8,
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderBottomWidth: 16,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor: "#00BFFF",
    zIndex: 20,
  },
  resultContainer: {
    backgroundColor: 'rgba(0, 191, 255, 0.1)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#00BFFF',
    marginBottom: 20,
  },
  resultText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
    textAlign: 'center',
  },
  resultNumber: {
    fontSize: 18,
    fontWeight: "900",
  },
  controlPanel: {
    width: '90%',
    backgroundColor: 'rgba(26, 26, 26, 0.9)',
    borderRadius: 15,
    padding: 15,
    borderWidth: 2,
    borderColor: 'rgba(0, 191, 255, 0.2)',
    marginBottom: 20,
  },
  sectionTitle: {
    color: '#00BFFF',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  chipContainer: {
    marginBottom: 15,
  },
  chipsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 10,
  },
  chip: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  chipSelected: {
    borderColor: '#FFF',
    transform: [{ scale: 1.1 }],
  },
  chipText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 12,
  },
  betButtons: {
    marginBottom: 15,
  },
  betRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  betButton: {
    flex: 1,
    marginHorizontal: 5,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 60,
  },
  betButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 14,
    marginBottom: 4,
  },
  betMultiplier: {
    color: '#FFD700',
    fontSize: 12,
    fontWeight: 'bold',
  },
  actionButtons: {
    gap: 10,
  },
  actionButton: {
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinButton: {
    backgroundColor: '#00BFFF',
  },
  clearButton: {
    backgroundColor: '#FF6B6B',
  },
  disabledButton: {
    opacity: 0.5,
  },
  spinButtonText: {
    color: '#000',
    fontWeight: 'bold',
    fontSize: 16,
  },
  clearButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
  bottomSpacer: {
    height: 20,
  },
});