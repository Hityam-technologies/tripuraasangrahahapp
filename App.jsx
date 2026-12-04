/**
 * Tripura Sangrahah App
 *
 * @format
 */

import React from 'react';
import { StatusBar, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator from './src/navigation/appNavigator';
import MaintenanceScreen from './src/components/maintenanceScreen';
import NoInternetScreen from './src/components/noInternetScreen';
import { NetworkProvider, useNetwork } from './src/context/networkContext';
import { AuthProvider, useAuth } from './src/context/authContext';
import { CatalogProvider } from './src/context/catalogContext';
import { BanglesProvider } from './src/context/banglesContext';
import { WardrobeProvider } from './src/context/wardrobeContext';
import { TryOnProvider } from './src/context/tryOnContext';
import { TabBarProvider } from './src/context/tabBarContext';
import { CartProvider } from './src/context/cartContext';
import { OrdersProvider } from './src/context/ordersContext';
import { PopupProvider } from './src/context/popupContext';
import { LoadingProvider } from './src/context/loadingContext';

function AppShell() {
  const { maintenance, forceUpdate, refreshUser } = useAuth();
  const { isOffline, retryConnection, isChecking } = useNetwork();

  const handleRetry = React.useCallback(async () => {
    const isOnline = await retryConnection();
    if (isOnline) {
      refreshUser?.().catch(() => {});
    }
    return isOnline;
  }, [retryConnection, refreshUser]);

  if (maintenance.active) {
    return <MaintenanceScreen notice={maintenance.notice} />;
  }

  if (forceUpdate) {
    return (
      <MaintenanceScreen
        title="Update required"
        notice="A newer version of Tripuraa Sangrahah is available. Please update the app to continue."
      />
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <NoInternetScreen
        visible={isOffline}
        onRetry={handleRetry}
        isChecking={isChecking}
      />
      <LoadingProvider>
        <CatalogProvider>
          <BanglesProvider>
            <WardrobeProvider>
              <TryOnProvider>
                <TabBarProvider>
                  <PopupProvider>
                    <CartProvider>
                      <OrdersProvider>
                        <NavigationContainer>
                          <AppNavigator />
                        </NavigationContainer>
                      </OrdersProvider>
                    </CartProvider>
                  </PopupProvider>
                </TabBarProvider>
              </TryOnProvider>
            </WardrobeProvider>
          </BanglesProvider>
        </CatalogProvider>
      </LoadingProvider>
    </View>
  );
}

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <NetworkProvider>
        <AuthProvider>
          <AppShell />
        </AuthProvider>
      </NetworkProvider>
    </SafeAreaProvider>
  );
}

export default App;
