// src/games/cards/Poker.js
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

// Hook de sonidos para Poker
const useGameSounds = () => {
  const [sounds, setSounds] = useState({});

  const loadSounds = async () => {
    try {
      console.log('🔊 Cargando sonidos para Poker...');
      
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

// Componente de animación de pérdida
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

// Componente de animación de victoria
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

export default function Poker({ navigation }) {
  const { manekiCoins, addCoins, subtractCoins, canAfford } = useCoins();
  const playSound = useGameSounds();
  
  const [bet, setBet] = useState(100);
  const [gameState, setGameState] = useState('betting');
  const [playerCards, setPlayerCards] = useState([]);
  const [communityCards, setCommunityCards] = useState([]);
  const [dealerCards, setDealerCards] = useState([]);
  const [result, setResult] = useState('');
  const [winAmount, setWinAmount] = useState(0);
  const [round, setRound] = useState(0);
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
    'A': 14, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, 
    '10': 10, 'J': 11, 'Q': 12, 'K': 13
  };

  const suits = ['♠', '♥', '♦', '♣'];

  const dealCard = () => {
    const values = Object.keys(cardValues);
    const value = values[Math.floor(Math.random() * values.length)];
    const suit = suits[Math.floor(Math.random() * suits.length)];
    return { value, suit };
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

  const evaluateHand = (cards) => {
    // Evaluación básica de manos de poker (simplificada)
    const values = cards.map(card => cardValues[card.value]);
    const suits = cards.map(card => card.suit);
    
    // Ordenar valores
    values.sort((a, b) => a - b);
    
    // Detectar pares, tríos, etc.
    const valueCounts = {};
    values.forEach(value => {
      valueCounts[value] = (valueCounts[value] || 0) + 1;
    });
    
    const counts = Object.values(valueCounts);
    
    // Detectar escalera
    let isStraight = false;
    if (values.length === 5) {
      isStraight = values[4] - values[0] === 4 || 
                  (values.includes(14) && values[0] === 2 && values[3] === 5); // Escalera A-5
    }
    
    // Detectar color
    const isFlush = suits.every(suit => suit === suits[0]);
    
    // Evaluar mano
    if (isStraight && isFlush) return { rank: 9, name: 'Escalera Real' };
    if (counts.includes(4)) return { rank: 8, name: 'Póquer' };
    if (counts.includes(3) && counts.includes(2)) return { rank: 7, name: 'Full House' };
    if (isFlush) return { rank: 6, name: 'Color' };
    if (isStraight) return { rank: 5, name: 'Escalera' };
    if (counts.includes(3)) return { rank: 4, name: 'Trío' };
    if (counts.filter(count => count === 2).length === 2) return { rank: 3, name: 'Doble Pareja' };
    if (counts.includes(2)) return { rank: 2, name: 'Pareja' };
    return { rank: 1, name: 'Carta Alta' };
  };

  const startGame = async () => {
    if (!canAfford(bet)) {
      await playSound('error');
      Alert.alert('Fondos Insuficientes', 'No tienes suficientes Maneki Coins para esta apuesta');
      return;
    }

    subtractCoins(bet, `Apuesta en Poker Texas Hold'em`);
    await playSound('coin');
    pulseAnimation();
    animateCards();

    setGameState('dealing');
    setResult('');
    setRound(1);

    // Repartir cartas iniciales
    setTimeout(async () => {
      const newPlayerCards = [dealCard(), dealCard()];
      const newDealerCards = [dealCard(), dealCard()];
      const newCommunityCards = [dealCard(), dealCard(), dealCard()];

      setPlayerCards(newPlayerCards);
      setDealerCards(newDealerCards);
      setCommunityCards(newCommunityCards);

      // Sonidos de cartas repartidas
      await playSound('card');
      setTimeout(async () => await playSound('card'), 150);
      setTimeout(async () => await playSound('card'), 300);
      setTimeout(async () => await playSound('card'), 450);
      setTimeout(async () => await playSound('card'), 600);
      setTimeout(async () => await playSound('card'), 750);
      setTimeout(async () => await playSound('card'), 900);

      setGameState('flop');
    }, 500);
  };

  const continueGame = async () => {
    if (round === 1) {
      // Turn
      await playSound('click');
      const newCard = dealCard();
      setCommunityCards(prev => [...prev, newCard]);
      await playSound('card');
      setRound(2);
      setGameState('turn');
    } else if (round === 2) {
      // River
      await playSound('click');
      const newCard = dealCard();
      setCommunityCards(prev => [...prev, newCard]);
      await playSound('card');
      setRound(3);
      setGameState('river');
      
      // Evaluar resultado final
      setTimeout(() => determineWinner(), 1000);
    }
  };

  const determineWinner = async () => {
    const allPlayerCards = [...playerCards, ...communityCards];
    const allDealerCards = [...dealerCards, ...communityCards];
    
    const playerHand = evaluateHand(allPlayerCards);
    const dealerHand = evaluateHand(allDealerCards);
    
    let winner = '';
    let newWinAmount = 0;
    
    if (playerHand.rank > dealerHand.rank) {
      winner = 'player';
      newWinAmount = bet * 2;
      setResult(`🎉 ¡GANASTE! ${playerHand.name} vs ${dealerHand.name}`);
      await playSound('win');
      triggerWinAnimation();
    } else if (dealerHand.rank > playerHand.rank) {
      winner = 'dealer';
      setResult(`💔 MANEKI gana. ${dealerHand.name} vs ${playerHand.name}`);
      await playSound('lose');
      triggerLoseAnimation();
    } else {
      winner = 'tie';
      newWinAmount = bet;
      setResult(`🤝 EMPATE. ${playerHand.name}`);
      await playSound('click');
    }
    
    if (newWinAmount > 0) {
      addCoins(newWinAmount, `Ganancia en Poker - ${winner}`);
      await playSound('coin');
    }
    
    setWinAmount(newWinAmount);
    setGameState('result');
    animateResult();
    pulseAnimation();
  };

  const resetGame = async () => {
    setBet(100);
    setGameState('betting');
    setPlayerCards([]);
    setCommunityCards([]);
    setDealerCards([]);
    setResult('');
    setWinAmount(0);
    setRound(0);
    setShowWinAnimation(false);
    setShowLoseAnimation(false);
    await playSound('click');
  };

  const renderCard = (card, index, isHidden = false) => {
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

    if (isHidden) {
      return (
        <Animated.View key={index} style={[styles.card, cardAnimation]}>
          <View style={styles.hiddenCard}>
            <View style={styles.cardPattern} />
          </View>
        </Animated.View>
      );
    }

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

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Animación de victoria */}
      <WinAnimation show={showWinAnimation} />

      {/* Animación de pérdida */}
      <LoseAnimation show={showLoseAnimation} />

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header compacto sin botón de salida */}
        <View style={styles.header}>
          <View style={styles.coinsContainer}>
            <Text style={styles.coinsLabel}>SALDO</Text>
            <View style={styles.coinsDisplay}>
              <Ionicons name="diamond" size={14} color="#FFD700" />
              <Text style={styles.coins}>{manekiCoins.toLocaleString()}</Text>
            </View>
          </View>
          
          <View style={styles.titleContainer}>
            <Text style={styles.title}>TEXAS HOLD'EM</Text>
          </View>

          {/* Espacio vacío donde estaba el botón de salida */}
          <View style={styles.emptySpace} />
        </View>

        {/* Área de Maneki */}
        {gameState !== 'betting' && (
          <View style={styles.area}>
            <View style={styles.areaHeader}>
              <Text style={styles.areaTitle}>MANEKI</Text>
              <Text style={styles.areaScore}>
                {gameState === 'result' ? 'REVELADO' : 'OCULTO'}
              </Text>
            </View>
            <View style={styles.cardsContainer}>
              {dealerCards.map((card, index) => 
                renderCard(card, index, gameState !== 'result')
              )}
            </View>
          </View>
        )}

        {/* Cartas Comunitarias */}
        {communityCards.length > 0 && (
          <View style={styles.area}>
            <View style={styles.areaHeader}>
              <Text style={styles.areaTitle}>CARTAS COMUNITARIAS</Text>
              <Text style={styles.areaScore}>
                {round === 1 ? 'FLOP' : round === 2 ? 'TURN' : 'RIVER'}
              </Text>
            </View>
            <View style={styles.cardsContainer}>
              {communityCards.map((card, index) => renderCard(card, index))}
            </View>
          </View>
        )}

        {/* Mensaje del juego */}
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
              winAmount > 0 ? styles.winMessage : styles.loseMessage
            ]}>
              {result}
            </Text>
          </Animated.View>
        )}

        {/* Cartas del Jugador */}
        {playerCards.length > 0 && (
          <View style={styles.area}>
            <View style={styles.areaHeader}>
              <Text style={styles.areaTitle}>TUS CARTAS</Text>
              <Text style={styles.areaScore}>JUGADOR</Text>
            </View>
            <View style={styles.cardsContainer}>
              {playerCards.map((card, index) => renderCard(card, index))}
            </View>
          </View>
        )}

        {/* Controles del juego */}
        <View style={styles.controls}>
          {gameState === 'betting' && (
            <View style={styles.betContainer}>
              <Text style={styles.betTitle}>SELECCIONE SU APUESTA</Text>
              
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
                onPress={startGame}
                disabled={bet === 0}
              >
                <Ionicons name="play" size={18} color="#FFF" />
                <Text style={styles.startButtonText}>INICIAR JUEGO</Text>
              </TouchableOpacity>
            </View>
          )}

          {(gameState === 'flop' || gameState === 'turn') && (
            <TouchableOpacity style={styles.continueButton} onPress={continueGame}>
              <Ionicons name="arrow-forward" size={18} color="#FFF" />
              <Text style={styles.continueButtonText}>
                {round === 1 ? 'REVELAR TURN' : 'REVELAR RIVER'}
              </Text>
            </TouchableOpacity>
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
    paddingBottom: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
    paddingHorizontal: 5,
  },
  coinsContainer: {
    alignItems: 'flex-start',
    flex: 1,
  },
  coinsLabel: {
    color: '#FFD700',
    fontSize: 10,
    fontWeight: 'bold',
    marginBottom: 3,
  },
  coinsDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#FFD700',
    gap: 5,
  },
  coins: {
    color: '#FFD700',
    fontSize: 12,
    fontWeight: 'bold',
  },
  titleContainer: {
    alignItems: 'center',
    flex: 1,
  },
  title: {
    color: '#FFD700',
    fontSize: 18,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  emptySpace: {
    width: 40,
  },
  area: {
    backgroundColor: 'rgba(26, 26, 26, 0.9)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#333',
  },
  areaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  areaTitle: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold',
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
    flexWrap: 'wrap',
  },
  card: {
    width: 55,
    height: 77,
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    margin: 4,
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
    fontSize: 18,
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
  hiddenCard: {
    width: '100%',
    height: '100%',
    backgroundColor: '#8B0000',
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardPattern: {
    width: '70%',
    height: '70%',
    backgroundColor: '#A52A2A',
    borderRadius: 4,
    opacity: 0.6,
  },
  messageContainer: {
    alignItems: 'center',
    marginVertical: 10,
    padding: 12,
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
  controls: {
    marginTop: 5,
    marginBottom: 15,
  },
  betContainer: {
    alignItems: 'center',
  },
  betTitle: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 15,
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
    paddingHorizontal: 15,
    paddingVertical: 10,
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
  currentBet: {
    color: '#FFD700',
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
    backgroundColor: 'rgba(139, 0, 0, 0.3)',
    paddingHorizontal: 15,
    paddingVertical: 8,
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
  },
  continueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#1D4ED8',
    gap: 8,
  },
  continueButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 12,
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
    marginLeft: -100,
    marginTop: -80,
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