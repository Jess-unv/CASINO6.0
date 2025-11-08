// src/games/cards/RedDog.js
import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  Animated,
  Easing,
  Dimensions,
  ScrollView,
  SafeAreaView,
  Vibration,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCoins } from '../../context/CoinsContext';
import { Audio } from 'expo-av';

const { width, height } = Dimensions.get('window');

// Hook de sonidos para Red Dog
const useGameSounds = () => {
  const [sounds, setSounds] = useState({});

  const loadSounds = async () => {
    try {
      console.log('🔊 Cargando sonidos para Red Dog...');
      
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });

      const soundObjects = {};

      const soundTypes = [
        { key: 'card', file: require('../../assets/sounds/card.mp3') },
        { key: 'click', file: require('../../assets/sounds/click.mp3') },
        { key: 'coin', file: require('../../assets/sounds/coin.mp3') },
        { key: 'error', file: require('../../assets/sounds/error.mp3') },
        { key: 'success', file: require('../../assets/sounds/success.mp3') }
      ];

      for (const { key, file } of soundTypes) {
        try {
          const soundObject = new Audio.Sound();
          await soundObject.loadAsync(file);
          soundObjects[key] = soundObject;
        } catch (error) {
          console.log(`❌ Error cargando sonido ${key}:`, error);
        }
      }

      setSounds(soundObjects);
      
    } catch (error) {
      console.log('❌ Error inicializando sistema de sonido:', error);
    }
  };

  const playSound = async (type) => {
    try {
      let soundKey;
      switch(type) {
        case 'win':
          soundKey = 'success';
          break;
        case 'lose':
          soundKey = 'error';
          break;
        case 'card':
          soundKey = 'card';
          break;
        case 'chip':
        case 'coin':
          soundKey = 'coin';
          break;
        case 'click':
        default:
          soundKey = 'click';
      }
      
      if (sounds[soundKey]) {
        await sounds[soundKey].replayAsync();
      } else {
        playVibration(type);
      }
      
    } catch (error) {
      playVibration(type);
    }
  };

  const playVibration = (type) => {
    switch(type) {
      case 'win':
        Vibration.vibrate([0, 100, 50, 100, 50, 100]);
        break;
      case 'lose':
        Vibration.vibrate([0, 300, 100, 300]);
        break;
      case 'card':
        Vibration.vibrate(30);
        break;
      case 'chip':
      case 'coin':
        Vibration.vibrate(20);
        break;
      case 'click':
      default:
        Vibration.vibrate(15);
    }
  };

  useEffect(() => {
    loadSounds();
    
    return () => {
      Object.values(sounds).forEach(sound => {
        if (sound) {
          sound.unloadAsync();
        }
      });
    };
  }, []);

  return playSound;
};

// Componente de animación de pérdida CORREGIDO
const LoseAnimation = ({ show }) => {
  const [scaleAnim] = useState(new Animated.Value(0));
  const [shakeAnim] = useState(new Animated.Value(0));

  useEffect(() => {
    if (show) {
      Animated.sequence([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 100,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(shakeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        })
      ]).start();
    } else {
      scaleAnim.setValue(0);
      shakeAnim.setValue(0);
    }
  }, [show]);

  const shakeInterpolation = shakeAnim.interpolate({
    inputRange: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1],
    outputRange: [0, -10, 10, -10, 10, -10, 10, -10, 10, -10, 0]
  });

  if (!show) return null;

  return (
    <Animated.View 
      style={[
        styles.animationContainer,
        styles.loseAnimation,
        {
          transform: [
            { scale: scaleAnim },
            { translateX: shakeInterpolation }
          ]
        }
      ]}
    >
      <Ionicons name="sad-outline" size={80} color="#EF4444" />
      <Text style={styles.loseText}>¡PERDISTE!</Text>
    </Animated.View>
  );
};

// Componente de animación de victoria CORREGIDO
const WinAnimation = ({ show }) => {
  const [scaleAnim] = useState(new Animated.Value(0));
  const [pulseAnim] = useState(new Animated.Value(1));

  useEffect(() => {
    if (show) {
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 100,
        friction: 8,
        useNativeDriver: true,
      }).start();

      // Animación de pulso continua
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      scaleAnim.setValue(0);
      pulseAnim.setValue(1);
    }
  }, [show]);

  if (!show) return null;

  return (
    <Animated.View 
      style={[
        styles.animationContainer,
        styles.winAnimation,
        {
          transform: [
            { scale: scaleAnim },
            { scale: pulseAnim }
          ]
        }
      ]}
    >
      <Ionicons name="trophy" size={80} color="#FFD700" />
      <Text style={styles.winText}>¡GANASTE!</Text>
    </Animated.View>
  );
};

export default function RedDog({ navigation }) {
  const { manekiCoins, addCoins, subtractCoins, canAfford } = useCoins();
  const playSound = useGameSounds();
  
  const [bet, setBet] = useState(0);
  const [cards, setCards] = useState([]);
  const [gameState, setGameState] = useState('betting');
  const [result, setResult] = useState('');
  const [winAmount, setWinAmount] = useState(0);
  const [spreadInfo, setSpreadInfo] = useState(null);
  const [showWinAnimation, setShowWinAnimation] = useState(false);
  const [showLoseAnimation, setShowLoseAnimation] = useState(false);
  
  const cardAnimations = useState(new Animated.Value(0))[0];
  const resultAnimations = useState(new Animated.Value(0))[0];
  const [pulseAnim] = useState(new Animated.Value(1));

  useEffect(() => {
    const initializeAudio = async () => {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });
    };
    initializeAudio();
  }, []);

  const cardValues = {
    '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, 
    '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14
  };

  const suits = ['♠', '♥', '♦', '♣'];

  const dealCard = () => {
    const values = Object.keys(cardValues);
    const value = values[Math.floor(Math.random() * values.length)];
    const suit = suits[Math.floor(Math.random() * suits.length)];
    return { value, suit, numeric: cardValues[value] };
  };

  const animateCards = () => {
    cardAnimations.setValue(0);
    Animated.timing(cardAnimations, {
      toValue: 1,
      duration: 600,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  };

  const animateResult = () => {
    resultAnimations.setValue(0);
    Animated.spring(resultAnimations, {
      toValue: 1,
      friction: 8,
      tension: 40,
      useNativeDriver: true,
    }).start();
  };

  const pulseAnimation = () => {
    Animated.sequence([
      Animated.timing(pulseAnim, {
        toValue: 1.1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(pulseAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const triggerWinAnimation = () => {
    setShowWinAnimation(true);
    setTimeout(() => setShowWinAnimation(false), 3000);
  };

  const triggerLoseAnimation = () => {
    setShowLoseAnimation(true);
    setTimeout(() => setShowLoseAnimation(false), 3000);
  };

  const calculateSpreadInfo = (card1, card2) => {
    const spread = Math.abs(card1.numeric - card2.numeric) - 1;
    
    if (spread === 0) {
      return { 
        message: '¡CARTAS CONSECUTIVAS!', 
        multiplier: 5,
        payout: 'Paga 5:1',
        color: '#10B981'
      };
    } else if (spread === 1) {
      return { 
        message: 'SPREAD DE 1 CARTA', 
        multiplier: 4,
        payout: 'Paga 4:1',
        color: '#2563EB'
      };
    } else if (spread === 2) {
      return { 
        message: 'SPREAD DE 2 CARTAS', 
        multiplier: 2,
        payout: 'Paga 2:1',
        color: '#F59E0B'
      };
    } else if (spread >= 3) {
      return { 
        message: `SPREAD DE ${spread} CARTAS`, 
        multiplier: 1,
        payout: 'Paga 1:1',
        color: '#DC2626'
      };
    }
    return null;
  };

  const startGame = async (betAmount) => {
    if (!canAfford(betAmount)) {
      await playSound('error');
      Alert.alert('Fondos Insuficientes', 'No tienes suficientes Maneki Coins para esta apuesta');
      return;
    }

    setBet(betAmount);
    subtractCoins(betAmount, `Apuesta en Red Dog`);
    await playSound('coin');
    pulseAnimation();
    animateCards();

    setGameState('dealing');
    setResult('');

    // Repartir dos cartas iniciales
    setTimeout(async () => {
      const card1 = dealCard();
      let card2 = dealCard();
      
      // Asegurar que las cartas sean diferentes
      while (card1.numeric === card2.numeric) {
        card2 = dealCard();
      }

      const newCards = [card1, card2];
      setCards(newCards);

      // Calcular información del spread
      const spreadData = calculateSpreadInfo(card1, card2);
      setSpreadInfo(spreadData);

      // Sonidos de cartas repartidas
      await playSound('card');
      setTimeout(async () => await playSound('card'), 200);

      setGameState('playing');
    }, 500);
  };

  const raiseBet = async (additionalBet) => {
    if (!canAfford(additionalBet)) {
      await playSound('error');
      Alert.alert('Fondos Insuficientes', 'No tienes suficientes Maneki Coins para aumentar la apuesta');
      return;
    }

    await playSound('coin');
    const newBet = bet + additionalBet;
    setBet(newBet);
    subtractCoins(additionalBet, `Aumento de apuesta en Red Dog`);

    // Repartir tercera carta
    setTimeout(async () => {
      const thirdCard = dealCard();
      const newCards = [...cards, thirdCard];
      setCards(newCards);

      await playSound('card');

      // Determinar resultado
      const [card1, card2, card3] = newCards;
      const spread = Math.abs(card1.numeric - card2.numeric) - 1;
      
      let finalWinAmount = 0;
      let resultMessage = '';

      if (card3.numeric > Math.min(card1.numeric, card2.numeric) && 
          card3.numeric < Math.max(card1.numeric, card2.numeric)) {
        // Ganó - La tercera carta está entre las dos primeras
        const multiplier = spreadInfo.multiplier;
        finalWinAmount = newBet * multiplier;
        
        addCoins(finalWinAmount, `Ganancia en Red Dog - Multiplicador ${multiplier}x`);
        resultMessage = `¡GANASTE! +${finalWinAmount.toLocaleString()} MC`;
        await playSound('win');
        triggerWinAnimation();
      } else if (card3.numeric === card1.numeric || card3.numeric === card2.numeric) {
        // Empate - Tercera carta igual a una de las primeras
        finalWinAmount = newBet;
        addCoins(finalWinAmount, `Empate en Red Dog - Devolución de apuesta`);
        resultMessage = `EMPATE - Recuperas tu apuesta`;
        await playSound('click');
      } else {
        // Pierde - Tercera carta fuera del rango
        resultMessage = 'PIERDES - La carta está fuera del rango';
        await playSound('lose');
        triggerLoseAnimation();
      }

      setWinAmount(finalWinAmount);
      setResult(resultMessage);
      setGameState('result');
      animateResult();
      pulseAnimation();
    }, 300);
  };

  const resetGame = async () => {
    setBet(0);
    setCards([]);
    setGameState('betting');
    setResult('');
    setWinAmount(0);
    setSpreadInfo(null);
    setShowWinAnimation(false);
    setShowLoseAnimation(false);
    await playSound('click');
  };

  const renderCard = (card, index) => {
    const cardAnimation = {
      transform: [
        {
          translateY: cardAnimations.interpolate({
            inputRange: [0, 1],
            outputRange: [-30, 0],
          }),
        },
        {
          scale: cardAnimations.interpolate({
            inputRange: [0, 1],
            outputRange: [0.8, 1],
          }),
        },
      ],
      opacity: cardAnimations,
    };

    const getCardColor = (suit) => {
      return suit === '♥' || suit === '♦' ? '#DC2626' : '#000000';
    };

    return (
      <Animated.View key={index} style={[styles.card, cardAnimation]}>
        <Text style={[styles.cardValue, { color: getCardColor(card.suit) }]}>
          {card.value}
        </Text>
        <Text style={[styles.cardSuit, { color: getCardColor(card.suit) }]}>
          {card.suit}
        </Text>
        <View style={styles.cardCorner}>
          <Text style={[styles.cardCornerValue, { color: getCardColor(card.suit) }]}>
            {card.value}
          </Text>
          <Text style={[styles.cardCornerSuit, { color: getCardColor(card.suit) }]}>
            {card.suit}
          </Text>
        </View>
      </Animated.View>
    );
  };

  const betAmounts = [50, 100, 250, 500];
  const raiseAmounts = [50, 100, 200];

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Animación de victoria CORREGIDA */}
      <WinAnimation show={showWinAnimation} />

      {/* Animación de pérdida CORREGIDA */}
      <LoseAnimation show={showLoseAnimation} />

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header compacto */}
        <Animated.View style={[styles.header, { transform: [{ scale: pulseAnim }] }]}>
          <View style={styles.coinsContainer}>
            <Text style={styles.coinsLabel}>SALDO DISPONIBLE</Text>
            <View style={styles.coinsDisplay}>
              <Ionicons name="diamond" size={14} color="#FFD700" />
              <Text style={styles.coins}>{manekiCoins.toLocaleString()} MC</Text>
            </View>
          </View>
          
          <View style={styles.titleContainer}>
            <Text style={styles.title}>RED DOG</Text>
            <Text style={styles.subtitle}>Entre Cartas</Text>
          </View>
        </Animated.View>

        {/* Área de cartas compacta */}
        {cards.length > 0 && (
          <View style={styles.cardsArea}>
            <View style={styles.areaHeader}>
              <Text style={styles.areaTitle}>CARTAS EN JUEGO</Text>
              <Text style={styles.areaScore}>
                {cards.length === 2 ? 'INICIAL' : 'FINAL'}
              </Text>
            </View>
            <View style={styles.cardsContainer}>
              {cards.map((card, index) => renderCard(card, index))}
              {cards.length === 2 && gameState === 'playing' && (
                <View style={styles.thirdCardPlaceholder}>
                  <Text style={styles.placeholderText}>?</Text>
                  <Text style={styles.placeholderSubtext}>3ª CARTA</Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Información del Spread compacta */}
        {spreadInfo && gameState === 'playing' && (
          <View style={[styles.spreadContainer, { borderColor: spreadInfo.color }]}>
            <Text style={[styles.spreadMessage, { color: spreadInfo.color }]}>
              {spreadInfo.message}
            </Text>
            <Text style={styles.spreadPayout}>{spreadInfo.payout}</Text>
            <Text style={styles.spreadMultiplier}>Multiplicador: {spreadInfo.multiplier}x</Text>
          </View>
        )}

        {/* Mensaje de resultado compacto */}
        {result && (
          <Animated.View style={[
            styles.messageContainer,
            {
              transform: [
                {
                  scale: resultAnimations.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.9, 1],
                  })
                },
                {
                  scale: pulseAnim
                }
              ]
            }
          ]}>
            <Text style={[
              styles.message,
              winAmount > 0 ? styles.winMessage : 
              result.includes('EMPATE') ? styles.tieMessage : styles.loseMessage
            ]}>
              {result}
            </Text>
            {bet > 0 && (
              <Text style={styles.betDisplay}>Apuesta: {bet.toLocaleString()} MC</Text>
            )}
          </Animated.View>
        )}

        {/* Controles del juego optimizados */}
        <View style={styles.controls}>
          {gameState === 'betting' && (
            <View style={styles.betContainer}>
              <Text style={styles.betTitle}>SELECCIONE SU APUESTA INICIAL</Text>
              
              <View style={styles.betAmounts}>
                {betAmounts.map(amount => (
                  <TouchableOpacity 
                    key={amount}
                    style={[
                      styles.betAmountButton,
                      !canAfford(amount) && styles.disabledButton,
                      bet === amount && styles.selectedBet
                    ]}
                    onPress={async () => {
                      if (canAfford(amount)) {
                        setBet(amount);
                        await playSound('click');
                        pulseAnimation();
                      } else {
                        await playSound('error');
                      }
                    }}
                    disabled={!canAfford(amount)}
                  >
                    <Text style={styles.betAmountText}>{amount.toLocaleString()}</Text>
                    <Text style={styles.betAmountSubtext}>MC</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.currentBet}>
                {bet > 0 ? `Apuesta: ${bet.toLocaleString()} MC` : 'Seleccione un monto'}
              </Text>

              <TouchableOpacity 
                style={[
                  styles.startButton,
                  bet === 0 && styles.disabledButton
                ]}
                onPress={() => bet > 0 && startGame(bet)}
                disabled={bet === 0}
              >
                <Ionicons name="play" size={18} color="#FFF" />
                <Text style={styles.startButtonText}>INICIAR JUEGO</Text>
              </TouchableOpacity>
            </View>
          )}

          {gameState === 'playing' && (
            <View style={styles.raiseContainer}>
              <Text style={styles.raiseTitle}>AUMENTAR APUESTA</Text>
              <Text style={styles.raiseSubtitle}>Actual: {bet.toLocaleString()} MC</Text>
              
              <View style={styles.raiseAmounts}>
                {raiseAmounts.map(amount => (
                  <TouchableOpacity
                    key={amount}
                    style={[
                      styles.raiseButton,
                      !canAfford(amount) && styles.disabledButton
                    ]}
                    onPress={async () => raiseBet(amount)}
                    disabled={!canAfford(amount)}
                  >
                    <Ionicons name="add-circle" size={16} color="#FFF" />
                    <Text style={styles.raiseButtonText}>+{amount.toLocaleString()}</Text>
                    <Text style={styles.raiseButtonSubtext}>MC</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {gameState === 'result' && (
            <TouchableOpacity style={styles.playAgainButton} onPress={resetGame}>
              <Ionicons name="refresh" size={18} color="#FFF" />
              <Text style={styles.playAgainText}>JUGAR DE NUEVO</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0A0A0A',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 15,
    paddingTop: 10,
    paddingBottom: 80,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingHorizontal: 5,
  },
  coinsContainer: {
    alignItems: 'flex-start',
    flex: 1,
  },
  coinsLabel: {
    color: '#FFD700',
    fontSize: 11,
    fontWeight: 'bold',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  coinsDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#FFD700',
    gap: 6,
  },
  coins: {
    color: '#FFD700',
    fontSize: 14,
    fontWeight: 'bold',
  },
  titleContainer: {
    alignItems: 'center',
    flex: 1,
  },
  title: {
    color: '#FFD700',
    fontSize: 20,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  subtitle: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '300',
    marginTop: 2,
  },
  cardsArea: {
    backgroundColor: 'rgba(26, 26, 26, 0.9)',
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#333',
  },
  areaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  areaTitle: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  areaScore: {
    color: '#FFD700',
    fontSize: 12,
    fontWeight: 'bold',
    backgroundColor: 'rgba(139, 0, 0, 0.3)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  cardsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  card: {
    width: 55,
    height: 77,
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    position: 'relative',
  },
  cardValue: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  cardSuit: {
    fontSize: 20,
  },
  cardCorner: {
    position: 'absolute',
    top: 4,
    left: 4,
    alignItems: 'center',
  },
  cardCornerValue: {
    fontSize: 8,
    fontWeight: 'bold',
  },
  cardCornerSuit: {
    fontSize: 6,
  },
  thirdCardPlaceholder: {
    width: 55,
    height: 77,
    backgroundColor: 'rgba(139, 0, 0, 0.7)',
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFD700',
    borderStyle: 'dashed',
  },
  placeholderText: {
    color: '#FFD700',
    fontSize: 18,
    fontWeight: 'bold',
  },
  placeholderSubtext: {
    color: '#FFF',
    fontSize: 8,
    marginTop: 2,
    textAlign: 'center',
  },
  spreadContainer: {
    backgroundColor: 'rgba(26, 26, 26, 0.9)',
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
    borderWidth: 2,
    alignItems: 'center',
  },
  spreadMessage: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 6,
  },
  spreadPayout: {
    color: '#FFD700',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  spreadMultiplier: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '600',
  },
  messageContainer: {
    alignItems: 'center',
    marginVertical: 12,
    padding: 15,
    backgroundColor: 'rgba(26, 26, 26, 0.9)',
    borderRadius: 10,
    borderWidth: 2,
    minHeight: 60,
    justifyContent: 'center',
  },
  message: {
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
    letterSpacing: 0.6,
    lineHeight: 18,
  },
  winMessage: {
    color: '#10B981',
    borderColor: '#10B981',
  },
  loseMessage: {
    color: '#EF4444',
    borderColor: '#EF4444',
  },
  tieMessage: {
    color: '#F59E0B',
    borderColor: '#F59E0B',
  },
  betDisplay: {
    color: '#FFF',
    fontSize: 12,
    marginTop: 6,
    fontWeight: '600',
  },
  controls: {
    marginTop: 8,
    marginBottom: 20,
  },
  betContainer: {
    alignItems: 'center',
  },
  betTitle: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 15,
    letterSpacing: 0.8,
    textAlign: 'center',
  },
  betAmounts: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    marginBottom: 15,
    gap: 8,
  },
  betAmountButton: {
    backgroundColor: '#2A2A2A',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#444',
    minWidth: 70,
  },
  selectedBet: {
    borderColor: '#FFD700',
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
  },
  betAmountText: {
    color: '#FFD700',
    fontSize: 14,
    fontWeight: 'bold',
  },
  betAmountSubtext: {
    color: '#FFF',
    fontSize: 10,
    marginTop: 2,
    opacity: 0.8,
  },
  currentBet: {
    color: '#FFD700',
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
    backgroundColor: 'rgba(139, 0, 0, 0.3)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10B981',
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#059669',
    gap: 8,
  },
  startButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 14,
    letterSpacing: 0.6,
  },
  raiseContainer: {
    alignItems: 'center',
  },
  raiseTitle: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  raiseSubtitle: {
    color: '#FFD700',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 15,
  },
  raiseAmounts: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 10,
    gap: 8,
  },
  raiseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2563EB',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#1D4ED8',
    gap: 4,
  },
  raiseButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 12,
  },
  raiseButtonSubtext: {
    color: '#FFF',
    fontSize: 9,
    opacity: 0.8,
  },
  playAgainButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#059669',
    gap: 8,
  },
  playAgainText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 14,
    letterSpacing: 0.6,
  },
  bottomSpacer: {
    height: 10,
  },
  disabledButton: {
    backgroundColor: '#1A1A1A',
    borderColor: '#333',
    opacity: 0.5,
  },
  // Estilos para animaciones - CORREGIDOS PARA CENTRAR
  animationContainer: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginLeft: -100, // Mitad del ancho aproximado del contenedor
    marginTop: -80, // Mitad del alto aproximado del contenedor
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    padding: 25,
    borderRadius: 20,
    borderWidth: 4,
    width: 200,
    height: 160,
  },
  winAnimation: {
    borderColor: '#FFD700',
  },
  loseAnimation: {
    borderColor: '#EF4444',
  },
  winText: {
    color: '#FFD700',
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 10,
    textAlign: 'center',
  },
  loseText: {
    color: '#EF4444',
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 10,
    textAlign: 'center',
  },
});