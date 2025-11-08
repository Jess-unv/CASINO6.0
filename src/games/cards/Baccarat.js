// src/games/cards/Baccarat.js
import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  TouchableOpacity, 
  StyleSheet, 
  Animated,
  Easing,
  Dimensions,
  Vibration,
  ScrollView,
  SafeAreaView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCoins } from '../../context/CoinsContext';
import { Audio } from 'expo-av';

const { width, height } = Dimensions.get('window');

// Hook de sonidos para Baccarat
const useGameSounds = () => {
  const [sounds, setSounds] = useState({});

  const loadSounds = async () => {
    try {
      console.log('🔊 Cargando sonidos para Baccarat...');
      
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

export default function Baccarat({ navigation }) {
  const { manekiCoins, addCoins, subtractCoins, canAfford } = useCoins();
  const playSound = useGameSounds();
  
  const [bet, setBet] = useState(0);
  const [betType, setBetType] = useState('');
  const [playerCards, setPlayerCards] = useState([]);
  const [bankerCards, setBankerCards] = useState([]);
  const [gameState, setGameState] = useState('betting');
  const [result, setResult] = useState('');
  const [winAmount, setWinAmount] = useState(0);
  const [playerScore, setPlayerScore] = useState(0);
  const [bankerScore, setBankerScore] = useState(0);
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
    'A': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, 
    '10': 0, 'J': 0, 'Q': 0, 'K': 0
  };

  const suits = ['♠', '♥', '♦', '♣'];

  const calculateScore = (cards) => {
    return cards.reduce((total, card) => total + cardValues[card.value], 0) % 10;
  };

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

  const placeBet = async (amount, type) => {
    if (!canAfford(amount)) {
      await playSound('error');
      setResult('❌ Fondos insuficientes');
      return;
    }
    
    setBet(amount);
    setBetType(type);
    subtractCoins(amount, `Apuesta en Baccarat - ${type}`);
    setGameState('dealing');
    setResult('');
    
    await playSound('coin');
    pulseAnimation();
    animateCards();

    // Repartir cartas iniciales
    setTimeout(async () => {
      const playerCard1 = dealCard();
      const playerCard2 = dealCard();
      const bankerCard1 = dealCard();
      const bankerCard2 = dealCard();

      const newPlayerCards = [playerCard1, playerCard2];
      const newBankerCards = [bankerCard1, bankerCard2];

      setPlayerCards(newPlayerCards);
      setBankerCards(newBankerCards);

      // Sonidos de cartas repartidas
      await playSound('card');
      setTimeout(async () => await playSound('card'), 200);
      setTimeout(async () => await playSound('card'), 400);
      setTimeout(async () => await playSound('card'), 600);

      // Calcular puntuaciones iniciales
      const initialPlayerScore = calculateScore(newPlayerCards);
      const initialBankerScore = calculateScore(newBankerCards);

      setPlayerScore(initialPlayerScore);
      setBankerScore(initialBankerScore);

      // Reglas del Baccarat para tercera carta
      let playerThirdCard = null;
      let bankerThirdCard = null;

      // Reglas para tercera carta del jugador
      if (initialPlayerScore <= 5) {
        setTimeout(async () => {
          playerThirdCard = dealCard();
          newPlayerCards.push(playerThirdCard);
          setPlayerCards([...newPlayerCards]);
          setPlayerScore(calculateScore(newPlayerCards));
          await playSound('card');
        }, 1000);
      }

      // Reglas para tercera carta del banco
      setTimeout(async () => {
        const currentPlayerScore = calculateScore(newPlayerCards);
        
        if (initialBankerScore <= 2) {
          bankerThirdCard = dealCard();
          newBankerCards.push(bankerThirdCard);
        } else if (initialBankerScore === 3 && (!playerThirdCard || cardValues[playerThirdCard?.value] !== 8)) {
          bankerThirdCard = dealCard();
          newBankerCards.push(bankerThirdCard);
        } else if (initialBankerScore === 4 && playerThirdCard && [2,3,4,5,6,7].includes(cardValues[playerThirdCard.value])) {
          bankerThirdCard = dealCard();
          newBankerCards.push(bankerThirdCard);
        } else if (initialBankerScore === 5 && playerThirdCard && [4,5,6,7].includes(cardValues[playerThirdCard.value])) {
          bankerThirdCard = dealCard();
          newBankerCards.push(bankerThirdCard);
        } else if (initialBankerScore === 6 && playerThirdCard && [6,7].includes(cardValues[playerThirdCard.value])) {
          bankerThirdCard = dealCard();
          newBankerCards.push(bankerThirdCard);
        }

        if (bankerThirdCard) {
          await playSound('card');
        }

        setBankerCards([...newBankerCards]);
        setBankerScore(calculateScore(newBankerCards));

        // Calcular resultado final
        setTimeout(async () => {
          const finalPlayerScore = calculateScore(newPlayerCards);
          const finalBankerScore = calculateScore(newBankerCards);

          let winner = '';
          if (finalPlayerScore > finalBankerScore) winner = 'player';
          else if (finalBankerScore > finalPlayerScore) winner = 'banker';
          else winner = 'tie';

          // Calcular premio
          let winMultiplier = 0;
          if (winner === type) {
            if (type === 'player') winMultiplier = 2;
            else if (type === 'banker') winMultiplier = 1.95;
            else if (type === 'tie') winMultiplier = 9;
          }

          const newWinAmount = Math.floor(amount * winMultiplier);
          setWinAmount(newWinAmount);

          if (winMultiplier > 0) {
            addCoins(newWinAmount, `Ganancia en Baccarat - ${type}`);
            setResult(`¡${winner.toUpperCase()} GANA! +${newWinAmount.toLocaleString()} MC`);
            await playSound('win');
            triggerWinAnimation();
          } else {
            setResult(`${winner.toUpperCase()} gana. Mejor suerte la próxima`);
            await playSound('lose');
            triggerLoseAnimation();
          }

          setGameState('result');
          animateResult();
          pulseAnimation();
        }, 500);
      }, 1500);
    }, 500);
  };

  const resetGame = async () => {
    setBet(0);
    setBetType('');
    setPlayerCards([]);
    setBankerCards([]);
    setGameState('betting');
    setResult('');
    setWinAmount(0);
    setPlayerScore(0);
    setBankerScore(0);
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
            outputRange: [-50, 0],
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

  const betAmounts = [100, 250, 500, 1000];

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
            <Text style={styles.title}>BACCARAT</Text>
          </View>

          {/* Espacio vacío donde estaba el botón de salida */}
          <View style={styles.emptySpace} />
        </View>

        {/* Área de apuestas */}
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

            <View style={styles.betOptions}>
              <TouchableOpacity 
                style={[
                  styles.betOption, 
                  styles.playerBet,
                  bet === 0 && styles.disabledBet
                ]}
                onPress={async () => bet > 0 && placeBet(bet, 'player')}
                disabled={bet === 0}
              >
                <Ionicons name="person" size={20} color="#FFF" />
                <Text style={styles.betOptionText}>JUGADOR</Text>
                <Text style={styles.betOdds}>1:1</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[
                  styles.betOption, 
                  styles.bankerBet,
                  bet === 0 && styles.disabledBet
                ]}
                onPress={async () => bet > 0 && placeBet(bet, 'banker')}
                disabled={bet === 0}
              >
                <Ionicons name="business" size={20} color="#FFF" />
                <Text style={styles.betOptionText}>MANEKI</Text>
                <Text style={styles.betOdds}>0.95:1</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[
                  styles.betOption, 
                  styles.tieBet,
                  bet === 0 && styles.disabledBet
                ]}
                onPress={async () => bet > 0 && placeBet(bet, 'tie')}
                disabled={bet === 0}
              >
                <Ionicons name="swap-horizontal" size={20} color="#FFF" />
                <Text style={styles.betOptionText}>EMPATE</Text>
                <Text style={styles.betOdds}>8:1</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Área del juego - COMPACTO */}
        {(gameState === 'dealing' || gameState === 'result') && (
          <View style={styles.gameArea}>
            {/* Cartas del Jugador */}
            <View style={styles.cardArea}>
              <View style={styles.areaHeader}>
                <Text style={styles.areaTitle}>JUGADOR</Text>
                <Text style={styles.areaScore}>{playerScore}</Text>
              </View>
              <View style={styles.cardsContainer}>
                {playerCards.map((card, index) => renderCard(card, index))}
              </View>
            </View>

            {/* Separador compacto */}
            <View style={styles.vsContainer}>
              <Text style={styles.vsText}>VS</Text>
            </View>

            {/* Cartas de Maneki */}
            <View style={styles.cardArea}>
              <View style={styles.areaHeader}>
                <Text style={styles.areaTitle}>MANEKI</Text>
                <Text style={styles.areaScore}>{bankerScore}</Text>
              </View>
              <View style={styles.cardsContainer}>
                {bankerCards.map((card, index) => renderCard(card, index))}
              </View>
            </View>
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
              winAmount > 0 ? styles.winMessage : styles.loseMessage
            ]}>
              {result}
            </Text>
          </Animated.View>
        )}

        {/* Botones de acción */}
        <View style={styles.controls}>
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
  betContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  betTitle: {
    color: '#FFF',
    fontSize: 16,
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
  betOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    gap: 8,
  },
  betOption: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    gap: 6,
  },
  playerBet: {
    backgroundColor: '#2563EB',
    borderColor: '#1D4ED8',
  },
  bankerBet: {
    backgroundColor: '#DC2626',
    borderColor: '#B91C1C',
  },
  tieBet: {
    backgroundColor: '#059669',
    borderColor: '#047857',
  },
  disabledBet: {
    opacity: 0.5,
  },
  betOptionText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 12,
    textAlign: 'center',
  },
  betOdds: {
    color: '#FFF',
    fontSize: 10,
    opacity: 0.9,
  },
  gameArea: {
    marginBottom: 15,
  },
  cardArea: {
    backgroundColor: 'rgba(26, 26, 26, 0.9)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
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
    fontSize: 16,
    fontWeight: 'bold',
    backgroundColor: 'rgba(139, 0, 0, 0.3)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  cardsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  vsContainer: {
    alignItems: 'center',
    marginVertical: 5,
  },
  vsText: {
    color: '#FFD700',
    fontSize: 14,
    fontWeight: 'bold',
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    paddingHorizontal: 15,
    paddingVertical: 5,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#FFD700',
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
  messageContainer: {
    alignItems: 'center',
    marginVertical: 10,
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
    alignItems: 'center',
    marginTop: 5,
  },
  playAgainButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10B981',
    paddingHorizontal: 25,
    paddingVertical: 10,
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