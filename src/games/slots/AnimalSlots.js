import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import * as Animatable from 'react-native-animatable';

const animals = ["🐯", "🐵", "🐘", "🦒", "🦁", "🐼", "🐻", "🦊"];

export default function AnimalSlots() {
  const [reels, setReels] = useState(["🐯", "🐯", "🐯"]);
  const [spinning, setSpinning] = useState(false);
  const [balance, setBalance] = useState(1000);
  const [bet, setBet] = useState(10);
  const [lastWin, setLastWin] = useState(0);
  const [multiplier, setMultiplier] = useState(1);

  const spin = async () => {
    if (spinning || balance < bet) return;
    
    setSpinning(true);
    setBalance(prev => prev - bet);
    setLastWin(0);

    // Animación con efecto de safari
    for (let i = 0; i < 6; i++) {
      setTimeout(() => {
        setReels(prev => prev.map(() => animals[Math.floor(Math.random() * animals.length)]));
      }, 200 * i);
    }

    // Resultado final con multiplicador aleatorio
    setTimeout(() => {
      const newReels = [
        animals[Math.floor(Math.random() * animals.length)],
        animals[Math.floor(Math.random() * animals.length)],
        animals[Math.floor(Math.random() * animals.length)]
      ];
      
      const randomMultiplier = Math.random() > 0.8 ? Math.floor(Math.random() * 3) + 2 : 1;
      setMultiplier(randomMultiplier);
      
      setReels(newReels);
      
      const win = calculateWin(newReels) * randomMultiplier;
      if (win > 0) {
        setLastWin(win);
        setBalance(prev => prev + win);
      }
      
      setSpinning(false);
    }, 1500);
  };

  const calculateWin = (currentReels) => {
    if (currentReels[0] === "🐯" && currentReels[1] === "🐯" && currentReels[2] === "🐯") {
      return bet * 20;
    }
    if (currentReels[0] === "🦁" && currentReels[1] === "🦁" && currentReels[2] === "🦁") {
      return bet * 15;
    }
    if (currentReels[0] === currentReels[1] && currentReels[1] === currentReels[2]) {
      return bet * 8;
    }
    if (currentReels[0] === currentReels[1] || currentReels[1] === currentReels[2]) {
      return bet * 2;
    }
    return 0;
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🐘 Safari Slots</Text>
      
      <View style={styles.balanceContainer}>
        <Text style={styles.balance}>Balance: ${balance}</Text>
        <Text style={styles.bet}>Apuesta: ${bet}</Text>
        <Text style={styles.multiplier}>Multiplicador: x{multiplier}</Text>
        {lastWin > 0 && (
          <Animatable.Text 
            animation="bounceIn" 
            style={styles.win}
          >
            ¡Ganaste: ${lastWin}!
          </Animatable.Text>
        )}
      </View>

      <View style={styles.slotsContainer}>
        {reels.map((symbol, index) => (
          <Animatable.View 
            key={index}
            animation={spinning ? "swing" : null}
            iterationCount="infinite"
            style={styles.reel}
          >
            <Text style={styles.symbol}>{symbol}</Text>
          </Animatable.View>
        ))}
      </View>

      <TouchableOpacity 
        style={[styles.spinButton, spinning && styles.spinButtonDisabled]} 
        onPress={spin}
        disabled={spinning}
      >
        <Text style={styles.spinButtonText}>
          {spinning ? '🌍 Safari...' : '🐘 Girar Safari'}
        </Text>
      </TouchableOpacity>

      <View style={styles.betOptions}>
        {[5, 10, 20, 50].map(amount => (
          <TouchableOpacity
            key={amount}
            style={[styles.betButton, bet === amount && styles.betButtonSelected]}
            onPress={() => setBet(amount)}
          >
            <Text style={styles.betButtonText}>${amount}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    padding: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FF9800',
    marginBottom: 20,
  },
  balanceContainer: {
    backgroundColor: '#2a2a2a',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
    alignItems: 'center',
  },
  balance: {
    color: '#FF9800',
    fontSize: 18,
    fontWeight: 'bold',
  },
  bet: {
    color: 'white',
    fontSize: 16,
  },
  multiplier: {
    color: '#FFD700',
    fontSize: 14,
  },
  win: {
    color: '#4CAF50',
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 5,
  },
  slotsContainer: {
    flexDirection: 'row',
    marginBottom: 30,
  },
  reel: {
    width: 80,
    height: 80,
    backgroundColor: '#2a2a2a',
    borderRadius: 10,
    margin: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FF9800',
  },
  symbol: {
    fontSize: 30,
  },
  spinButton: {
    backgroundColor: '#FF9800',
    padding: 15,
    borderRadius: 10,
    minWidth: 150,
    alignItems: 'center',
    marginBottom: 20,
  },
  spinButtonDisabled: {
    backgroundColor: '#666',
  },
  spinButtonText: {
    color: '#000',
    fontSize: 18,
    fontWeight: 'bold',
  },
  betOptions: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  betButton: {
    backgroundColor: '#333',
    padding: 10,
    margin: 5,
    borderRadius: 5,
    minWidth: 50,
    alignItems: 'center',
  },
  betButtonSelected: {
    backgroundColor: '#FF9800',
  },
  betButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
});