// src/games/dice/SicBo.js
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function SicBo({ navigation }) {
  const [coins, setCoins] = useState(1000);
  const [bet, setBet] = useState(0);
  const [dice, setDice] = useState([1, 1, 1]);
  const [gameState, setGameState] = useState('betting');
  const [result, setResult] = useState('');
  const [betType, setBetType] = useState('');

  const diceFaces = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

  const placeBet = (amount, type) => {
    if (coins < amount) return;
    
    setBet(amount);
    setBetType(type);
    setCoins(coins - amount);
    setGameState('rolling');
    
    // Tirar tres dados
    const roll1 = Math.floor(Math.random() * 6) + 1;
    const roll2 = Math.floor(Math.random() * 6) + 1;
    const roll3 = Math.floor(Math.random() * 6) + 1;
    const total = roll1 + roll2 + roll3;
    
    setDice([roll1, roll2, roll3]);

    let winAmount = 0;
    let resultText = '';

    // Evaluar diferentes tipos de apuestas
    if (type === 'small' && total >= 4 && total <= 10) {
      winAmount = amount * 2;
      resultText = `¡Pequeño! ${total} +${winAmount} coins`;
    } else if (type === 'big' && total >= 11 && total <= 17) {
      winAmount = amount * 2;
      resultText = `¡Grande! ${total} +${winAmount} coins`;
    } else if (type === 'triple' && roll1 === roll2 && roll2 === roll3) {
      winAmount = amount * 30;
      resultText = `¡TRIPLE ${roll1}! +${winAmount} coins`;
    } else if (type === 'any_triple' && roll1 === roll2 && roll2 === roll3) {
      winAmount = amount * 30;
      resultText = `¡TRIPLE! +${winAmount} coins`;
    } else if (type === 'double' && (roll1 === roll2 || roll2 === roll3 || roll1 === roll3)) {
      winAmount = amount * 10;
      resultText = `¡DOBLE! +${winAmount} coins`;
    } else {
      resultText = `Total: ${total}. Sin premio`;
    }

    if (winAmount > 0) {
      setCoins(coins + winAmount);
    }

    setResult(resultText);
    setGameState('result');
  };

  const resetGame = () => {
    setBet(0);
    setBetType('');
    setGameState('betting');
    setResult('');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#FFD700" />
        </TouchableOpacity>
        <Text style={styles.coins}>💰 {coins} coins</Text>
      </View>

      <Text style={styles.title}>🎲 Sic Bo</Text>

      {/* Dados */}
      <View style={styles.diceContainer}>
        {dice.map((die, index) => (
          <Text key={index} style={styles.dice}>{diceFaces[die - 1]}</Text>
        ))}
      </View>

      <Text style={styles.total}>Total: {dice.reduce((a, b) => a + b, 0)}</Text>

      {result ? <Text style={styles.result}>{result}</Text> : null}

      {/* Controles */}
      <View style={styles.controls}>
        {gameState === 'betting' && (
          <View style={styles.betContainer}>
            <Text style={styles.betTitle}>Apuesta: {bet} coins</Text>
            <View style={styles.betAmounts}>
              {[10, 25, 50, 100].map(amount => (
                <TouchableOpacity
                  key={amount}
                  style={[styles.amountButton, coins < amount && styles.disabledButton]}
                  onPress={() => setBet(amount)}
                  disabled={coins < amount}
                >
                  <Text style={styles.amountButtonText}>{amount}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.betTypeTitle}>Selecciona tipo de apuesta:</Text>
            <View style={styles.betTypes}>
              <TouchableOpacity 
                style={[styles.betType, { backgroundColor: '#2563EB' }]}
                onPress={() => placeBet(bet, 'small')}
                disabled={bet === 0}
              >
                <Text style={styles.betTypeText}>Pequeño (4-10) x2</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.betType, { backgroundColor: '#DC2626' }]}
                onPress={() => placeBet(bet, 'big')}
                disabled={bet === 0}
              >
                <Text style={styles.betTypeText}>Grande (11-17) x2</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.betType, { backgroundColor: '#059669' }]}
                onPress={() => placeBet(bet, 'double')}
                disabled={bet === 0}
              >
                <Text style={styles.betTypeText}>Cualquier Doble x10</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.betType, { backgroundColor: '#7C3AED' }]}
                onPress={() => placeBet(bet, 'triple')}
                disabled={bet === 0}
              >
                <Text style={styles.betTypeText}>Triple Específico x30</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {gameState === 'result' && (
          <TouchableOpacity style={styles.resetButton} onPress={resetGame}>
            <Text style={styles.resetButtonText}>Jugar Otra Vez</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F0F',
    padding: 20,
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 20,
  },
  backButton: {
    padding: 10,
  },
  coins: {
    color: '#FFD700',
    fontSize: 20,
    fontWeight: 'bold',
  },
  title: {
    color: '#FFD700',
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 30,
  },
  diceContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 20,
  },
  dice: {
    fontSize: 60,
    marginHorizontal: 10,
  },
  total: {
    color: '#FFF',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  result: {
    color: '#FFD700',
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 20,
    fontWeight: 'bold',
  },
  controls: {
    alignItems: 'center',
    width: '100%',
  },
  betContainer: {
    alignItems: 'center',
    width: '100%',
  },
  betTitle: {
    color: '#FFD700',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  betAmounts: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  amountButton: {
    backgroundColor: '#333',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 10,
    marginHorizontal: 5,
  },
  amountButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
  },
  disabledButton: {
    backgroundColor: '#666',
  },
  betTypeTitle: {
    color: '#FFF',
    fontSize: 16,
    marginBottom: 15,
    textAlign: 'center',
  },
  betTypes: {
    width: '100%',
  },
  betType: {
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 8,
    marginBottom: 10,
    alignItems: 'center',
  },
  betTypeText: {
    color: '#FFF',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  resetButton: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
  },
  resetButtonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
});