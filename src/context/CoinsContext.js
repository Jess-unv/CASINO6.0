// src/context/CoinsContext.js
import React, { createContext, useState, useContext, useEffect, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../config/supabase';

const CoinsContext = createContext();

export const useCoins = () => {
  const context = useContext(CoinsContext);
  if (!context) {
    throw new Error('useCoins debe ser usado dentro de un CoinsProvider');
  }
  return context;
};

export const CoinsProvider = ({ children }) => {
  const [manekiCoins, setManekiCoins] = useState(10000);
  const [transactions, setTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lastSync, setLastSync] = useState(null);
  
  // Referencias para evitar bucles
  const isInitialized = useRef(false);
  const subscriptionRef = useRef(null);
  const userIdRef = useRef(null);

  // Cargar datos iniciales y configurar tiempo real
  useEffect(() => {
    if (isInitialized.current) return;
    
    initializeCoinsSystem();
    
    return () => {
      // Limpiar suscripciones al desmontar
      if (subscriptionRef.current) {
        subscriptionRef.current.unsubscribe();
      }
    };
  }, []);

  const initializeCoinsSystem = async () => {
    try {
      setIsLoading(true);
      console.log('🔄 Inicializando sistema de coins...');
      
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        userIdRef.current = user.id;
        console.log('👤 Usuario autenticado:', user.id);
        
        // Cargar datos iniciales
        await loadInitialData(user.id);
        
        // Configurar suscripciones en tiempo real
        await setupRealtimeSubscriptions(user.id);
        
        isInitialized.current = true;
      } else {
        console.log('🚫 Usuario no autenticado, cargando datos locales');
        await loadFromAsyncStorage();
        isInitialized.current = true;
      }
    } catch (error) {
      console.error('❌ Error inicializando sistema:', error);
      await loadFromAsyncStorage();
    } finally {
      setIsLoading(false);
    }
  };

  const loadInitialData = async (userId) => {
    try {
      console.log('📥 Cargando datos iniciales para usuario:', userId);
      
      // Cargar coins y transacciones en paralelo
      const [coinsData, transactionsData] = await Promise.all([
        loadCoinsFromSupabase(userId),
        loadTransactionsFromSupabase(userId)
      ]);

      // Actualizar estado
      setManekiCoins(coinsData);
      setTransactions(transactionsData);
      setLastSync(new Date().toISOString());
      
      console.log('✅ Datos cargados - Coins:', coinsData, 'Transacciones:', transactionsData.length);
    } catch (error) {
      console.error('❌ Error cargando datos iniciales:', error);
      throw error;
    }
  };

  const loadCoinsFromSupabase = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('user_coins')
        .select('maneki_coins')
        .eq('user_id', userId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // No existe registro, crear uno
          console.log('📝 Creando registro inicial de coins');
          await initializeUserCoins(userId);
          return 10000;
        }
        throw error;
      }

      return data?.maneki_coins || 10000;
    } catch (error) {
      console.error('❌ Error cargando coins:', error);
      return 10000;
    }
  };

  const loadTransactionsFromSupabase = async (userId, limit = 50) => {
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;

      return data.map(transaction => ({
        id: transaction.id,
        amount: transaction.amount,
        type: transaction.type,
        description: transaction.description,
        date: transaction.created_at,
        balance: transaction.balance_after || 0,
        user_dest: transaction.user_dest
      }));
    } catch (error) {
      console.error('❌ Error cargando transacciones:', error);
      return [];
    }
  };

  const initializeUserCoins = async (userId) => {
    try {
      const { error } = await supabase
        .from('user_coins')
        .insert({
          user_id: userId,
          maneki_coins: 10000,
          last_updated: new Date().toISOString()
        });

      if (error) throw error;
      console.log('✅ Registro de coins inicializado');
    } catch (error) {
      console.error('❌ Error inicializando coins:', error);
    }
  };

  const setupRealtimeSubscriptions = async (userId) => {
    try {
      console.log('🔔 Configurando suscripciones en tiempo real...');

      // Suscripción a cambios en user_coins
      const coinsSubscription = supabase
        .channel('coins-changes')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'user_coins',
            filter: `user_id=eq.${userId}`
          },
          (payload) => {
            console.log('🔄 Cambio en coins detectado:', payload);
            if (payload.new && payload.new.maneki_coins !== undefined) {
              setManekiCoins(payload.new.maneki_coins);
              console.log('💰 Coins actualizados:', payload.new.maneki_coins);
            }
          }
        )
        .subscribe((status) => {
          console.log('📡 Estado suscripción coins:', status);
        });

      // Suscripción a nuevas transacciones
      const transactionsSubscription = supabase
        .channel('transactions-changes')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'transactions',
            filter: `user_id=eq.${userId}`
          },
          async (payload) => {
            console.log('🔄 Nueva transacción detectada:', payload);
            
            // Recargar transacciones más recientes
            const newTransactions = await loadTransactionsFromSupabase(userId);
            setTransactions(newTransactions);
            
            // Actualizar coins si viene en la transacción
            if (payload.new.balance_after) {
              setManekiCoins(payload.new.balance_after);
            }
            
            console.log('📊 Transacciones actualizadas:', newTransactions.length);
          }
        )
        .subscribe((status) => {
          console.log('📡 Estado suscripción transacciones:', status);
        });

      subscriptionRef.current = {
        coins: coinsSubscription,
        transactions: transactionsSubscription
      };

      console.log('✅ Suscripciones configuradas correctamente');
    } catch (error) {
      console.error('❌ Error configurando suscripciones:', error);
    }
  };

  const loadFromAsyncStorage = async () => {
    try {
      const [savedCoins, savedTransactions] = await Promise.all([
        AsyncStorage.getItem('manekiCoins'),
        AsyncStorage.getItem('coinTransactions')
      ]);
      
      if (savedCoins) {
        setManekiCoins(parseInt(savedCoins));
      }
      if (savedTransactions) {
        setTransactions(JSON.parse(savedTransactions));
      }
      
      console.log('📱 Datos cargados desde almacenamiento local');
    } catch (error) {
      console.error('❌ Error cargando desde AsyncStorage:', error);
    }
  };

  // FUNCIONES PRINCIPALES MEJORADAS

  const refreshCoins = async () => {
    try {
      console.log('🔄 Forzando actualización de coins...');
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        const currentCoins = await loadCoinsFromSupabase(user.id);
        setManekiCoins(currentCoins);
        
        const currentTransactions = await loadTransactionsFromSupabase(user.id);
        setTransactions(currentTransactions);
        
        setLastSync(new Date().toISOString());
        console.log('✅ Datos actualizados manualmente');
      }
    } catch (error) {
      console.error('❌ Error refrescando coins:', error);
    }
  };

  const addCoins = async (amount, description = 'Compra de monedas') => {
    try {
      console.log(`💰 Agregando ${amount} coins: ${description}`);
      
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('Usuario no autenticado');
      }

      const newBalance = manekiCoins + amount;

      // Actualizar estado local inmediatamente (para respuesta rápida)
      setManekiCoins(newBalance);

      // Registrar transacción en Supabase
      const { data: transaction, error } = await supabase
        .from('transactions')
        .insert({
          user_id: user.id,
          type: 'compra',
          amount: amount,
          description: description,
          balance_after: newBalance,
          created_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) throw error;

      console.log('✅ Coins agregados correctamente');
      return newBalance;
    } catch (error) {
      console.error('❌ Error agregando coins:', error);
      // Revertir cambios locales en caso de error
      await refreshCoins();
      throw error;
    }
  };

  const subtractCoins = async (amount, description = 'Apuesta en juego') => {
    try {
      console.log(`💰 Restando ${amount} coins: ${description}`);
      
      if (manekiCoins < amount) {
        throw new Error('Fondos insuficientes');
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('Usuario no autenticado');
      }

      const newBalance = manekiCoins - amount;

      // Actualizar estado local inmediatamente
      setManekiCoins(newBalance);

      // Registrar transacción en Supabase
      const { data: transaction, error } = await supabase
        .from('transactions')
        .insert({
          user_id: user.id,
          type: 'gasto',
          amount: -amount,
          description: description,
          balance_after: newBalance,
          created_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) throw error;

      console.log('✅ Coins restados correctamente');
      return newBalance;
    } catch (error) {
      console.error('❌ Error restando coins:', error);
      await refreshCoins();
      throw error;
    }
  };

  const transferCoins = async (amount, recipientIdentifier, description = 'Transferencia') => {
    try {
      console.log(`🔄 Transferiendo ${amount} coins a: ${recipientIdentifier}`);
      
      // Validaciones
      if (!recipientIdentifier?.trim()) {
        throw new Error('Ingresa el email o ID de casino del destinatario');
      }

      if (!amount || amount <= 0) {
        throw new Error('Ingresa un monto válido');
      }

      if (amount < 10) {
        throw new Error('El monto mínimo de transferencia es 10 monedas');
      }

      if (amount > manekiCoins) {
        throw new Error('Fondos insuficientes');
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('Usuario no autenticado');
      }

      // Usar la función de PostgreSQL
      const { data: result, error: transferError } = await supabase.rpc('transferir_monedas', {
        remitente_id: user.id,
        destinatario_identificador: recipientIdentifier.trim(),
        monto: amount,
        descripcion: description
      });

      if (transferError) {
        console.error('❌ Error en RPC transferir_monedas:', transferError);
        throw new Error('Error de conexión con el servidor');
      }

      if (!result.exito) {
        throw new Error(result.error);
      }

      console.log('✅ Transferencia exitosa:', result);
      
      // Las suscripciones en tiempo real actualizarán automáticamente el estado
      return {
        success: true,
        newBalance: result.nuevo_saldo,
        recipientName: result.nombre_destinatario,
        recipientId: result.identificador_destinatario,
        amount: result.monto_transferido
      };

    } catch (error) {
      console.error('❌ Error en transferencia:', error);
      await refreshCoins(); // Sincronizar estado actual
      throw error;
    }
  };

  const getTransactionHistory = (limit = 50) => {
    return transactions.slice(0, limit);
  };

  const canAfford = (amount) => manekiCoins >= amount;

  const getDailyBonus = async () => {
    return await addCoins(1000, 'Bono diario');
  };

  const resetCoins = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await initializeUserCoins(user.id);
      await refreshCoins();
    }
  };

  const value = {
    manekiCoins,
    transactions,
    isLoading,
    lastSync,
    addCoins,
    subtractCoins,
    transferCoins,
    resetCoins,
    refreshCoins,
    getTransactionHistory,
    canAfford,
    getDailyBonus
  };

  return (
    <CoinsContext.Provider value={value}>
      {children}
    </CoinsContext.Provider>
  );
};