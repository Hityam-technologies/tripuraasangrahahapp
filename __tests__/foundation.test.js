import React from 'react';
import renderer, { act } from 'react-test-renderer';
import NetInfo from '@react-native-community/netinfo';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { CartProvider, useCart } from '../src/context/cartContext';
import { PopupProvider, usePopup } from '../src/context/popupContext';
import { OrdersProvider, useOrders } from '../src/context/ordersContext';
import { NetworkProvider, probeInternet, useNetwork } from '../src/context/networkContext';
import { AuthProvider } from '../src/context/authContext';
import { BanglesProvider, MAX_WRIST_STACK, useBangles } from '../src/context/banglesContext';
import BangleHandCanvas from '../src/components/bangleHandCanvas';
import BangleTryOnStudio from '../src/components/bangleTryOnStudio';
import { originalMediaUrl, presentBangle } from '../src/api/media';
import * as apiClient from '../src/api/client';

describe('Cart Foundation and Context', () => {
  const mockSaree1 = {
    id: 'saree-101',
    title: 'Kanjeevaram Crimson Silk',
    numericPrice: 42000,
    price: '₹42,000',
    productCode: 'KAN-101',
  };

  const mockSaree2 = {
    id: 'saree-102',
    title: 'Banarasi Gold Brocade',
    numericPrice: 58000,
    price: '₹58,000',
    productCode: 'BAN-102',
  };

  let cartApi;

  function TestConsumer() {
    cartApi = useCart();
    return null;
  }

  test('initializes with empty cart and supports add, update, remove, clear', () => {
    act(() => {
      renderer.create(
        <PopupProvider>
          <CartProvider>
            <TestConsumer />
          </CartProvider>
        </PopupProvider>,
      );
    });

    expect(cartApi.cartItems).toEqual([]);
    expect(cartApi.cartCount).toBe(0);
    expect(cartApi.subtotal).toBe(0);
    expect(cartApi.totalAmount).toBe(0);

    // Add saree 1
    act(() => {
      cartApi.addToCart(mockSaree1, 1);
    });

    expect(cartApi.cartCount).toBe(1);
    expect(cartApi.subtotal).toBe(42000);
    expect(cartApi.isInCart('saree-101')).toBe(true);

    // Add saree 2 with quantity 2
    act(() => {
      cartApi.addToCart(mockSaree2, 2);
    });

    expect(cartApi.cartCount).toBe(3);
    expect(cartApi.subtotal).toBe(42000 + 58000 * 2);
    expect(cartApi.isInCart('saree-102')).toBe(true);

    // Update quantity: saree 1 becomes 4, saree 2 is 2 -> total is 6
    act(() => {
      cartApi.updateQuantity('saree-101', 4);
    });

    expect(cartApi.cartCount).toBe(6);

    // Remove item when quantity set to 0
    act(() => {
      cartApi.updateQuantity('saree-101', 0);
    });

    expect(cartApi.cartCount).toBe(2);
    expect(cartApi.isInCart('saree-101')).toBe(false);

    // Clear cart
    act(() => {
      cartApi.clearCart();
    });

    expect(cartApi.cartCount).toBe(0);
    expect(cartApi.cartItems).toEqual([]);
  });
});

describe('Popup Foundation and Context', () => {
  let popupApi;

  function PopupConsumer() {
    popupApi = usePopup();
    return null;
  }

  test('supports showAlert, showConfirm, and hidePopup', () => {
    act(() => {
      renderer.create(
        <PopupProvider>
          <PopupConsumer />
        </PopupProvider>,
      );
    });

    expect(typeof popupApi.showAlert).toBe('function');
    expect(typeof popupApi.showConfirm).toBe('function');
    expect(typeof popupApi.showPopup).toBe('function');
    expect(typeof popupApi.hidePopup).toBe('function');

    // Trigger alert
    act(() => {
      popupApi.showAlert({
        title: 'Information',
        message: 'Order placed successfully.',
      });
    });

    // Trigger confirm with destructive action
    act(() => {
      popupApi.showConfirm({
        title: 'Remove Item',
        message: 'Are you sure?',
        destructive: true,
        onConfirm: () => { },
      });
    });

    act(() => {
      popupApi.hidePopup();
    });
  });
});

describe('Orders Foundation and Context', () => {
  let ordersApi;

  function OrdersConsumer() {
    ordersApi = useOrders();
    return null;
  }

  test('manages addresses and successfully places orders', () => {
    act(() => {
      renderer.create(
        <OrdersProvider>
          <OrdersConsumer />
        </OrdersProvider>,
      );
    });

    expect(ordersApi.orders).toEqual([]);
    expect(ordersApi.ordersCount).toBe(0);
    expect(ordersApi.selectedAddress).toBeNull();

    // Test add address first (no dummy default address)
    act(() => {
      ordersApi.addAddress({
        fullName: 'Anita Desai',
        phone: '+91 99887 76655',
        addressLine1: 'Villa 12, Jubilee Hills',
        city: 'Hyderabad',
        state: 'Telangana',
        postalCode: '500033',
        type: 'Home',
      });
    });

    expect(ordersApi.selectedAddress.fullName).toBe('Anita Desai');

    act(() => {
      ordersApi.placeOrder({
        items: [
          {
            id: 'saree-1',
            quantity: 1,
            product: {
              id: 'saree-1',
              title: 'Kanjeevaram Silk',
              price: '₹42,000',
              numericPrice: 42000,
            },
          },
        ],
        totalAmount: 42000,
        subtotal: 42000,
        paymentMethod: 'COD',
      });
    });

    expect(ordersApi.ordersCount).toBe(1);
    expect(ordersApi.orders[0].orderNumber).toBeTruthy();
    expect(ordersApi.orders[0].status).toBe('CONFIRMED');
    expect(ordersApi.orders[0].paymentMethod).toBe('COD');
  });
});

describe('Media Original Quality URL Helper', () => {
  test('forces orig-true on ImageKit assets while preserving external and streaming URLs', () => {
    expect(originalMediaUrl('https://ik.imagekit.io/ts/hero/runway.mp4')).toBe(
      'https://ik.imagekit.io/ts/hero/runway.mp4?tr=orig-true',
    );
    expect(originalMediaUrl('https://ik.imagekit.io/ts/hero/runway.mp4?updatedAt=123')).toBe(
      'https://ik.imagekit.io/ts/hero/runway.mp4?updatedAt=123&tr=orig-true',
    );
    expect(originalMediaUrl('https://ik.imagekit.io/ts/tr:w-640,q-50/hero/runway.mp4')).toBe(
      'https://ik.imagekit.io/ts/hero/runway.mp4?tr=orig-true',
    );
    expect(originalMediaUrl('https://ik.imagekit.io/ts/hero/ik-master.m3u8?tr=sr-360_720')).toBe(
      'https://ik.imagekit.io/ts/hero/ik-master.m3u8?tr=sr-360_720',
    );
    expect(originalMediaUrl('https://cdn.example.com/runway.mp4')).toBe(
      'https://cdn.example.com/runway.mp4',
    );
  });
});

describe('Network Reachability and APK Fallback', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  test('probeInternet succeeds when any fallback endpoint responds even if clients3 fails', async () => {
    global.fetch = jest.fn(async (url) => {
      if (String(url).includes('cp.cloudflare.com')) {
        return { status: 204 };
      }
      throw new Error('Blocked endpoint');
    });

    const reachable = await probeInternet(1000);
    expect(reachable).toBe(true);
  });

  test('probeInternet returns false when every endpoint fails', async () => {
    global.fetch = jest.fn(async () => {
      throw new Error('Network request failed');
    });

    const reachable = await probeInternet(1000);
    expect(reachable).toBe(false);
  });

  test('NetworkProvider ignores unknown state and stays online if HTTP probe succeeds despite NetInfo none', async () => {
    jest.useFakeTimers();
    let listener = null;
    jest.spyOn(NetInfo, 'fetch').mockResolvedValue({
      type: 'wifi',
      isConnected: true,
      isInternetReachable: true,
    });
    jest.spyOn(NetInfo, 'addEventListener').mockImplementation((cb) => {
      listener = cb;
      return () => { };
    });

    global.fetch = jest.fn(async () => ({ status: 204 }));

    let networkApi;
    function NetworkConsumer() {
      networkApi = useNetwork();
      return null;
    }

    let tree;
    await act(async () => {
      tree = renderer.create(
        <NetworkProvider>
          <NetworkConsumer />
        </NetworkProvider>,
      );
      await Promise.resolve();
    });

    expect(networkApi.isOffline).toBe(false);

    // Unknown initial native state must never trigger offline UI
    await act(async () => {
      listener?.({ type: 'unknown', isConnected: false, isInternetReachable: false });
      jest.advanceTimersByTime(1000);
      await Promise.resolve();
    });
    expect(networkApi.isOffline).toBe(false);

    // Stale NetInfo disconnection keeps online UI when HTTP probe still works
    await act(async () => {
      listener?.({ type: 'none', isConnected: false, isInternetReachable: false });
      jest.advanceTimersByTime(900);
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(networkApi.isOffline).toBe(false);

    act(() => {
      tree.unmount();
    });
  });

  test('NetworkProvider transitions offline only when NetInfo and probes fail, and recovers on retry', async () => {
    jest.useFakeTimers();
    let listener = null;
    jest.spyOn(NetInfo, 'fetch').mockResolvedValue({
      type: 'cellular',
      isConnected: true,
      isInternetReachable: true,
    });
    jest.spyOn(NetInfo, 'refresh').mockResolvedValue({
      type: 'none',
      isConnected: false,
      isInternetReachable: false,
    });
    jest.spyOn(NetInfo, 'addEventListener').mockImplementation((cb) => {
      listener = cb;
      return () => { };
    });

    global.fetch = jest.fn(async () => {
      throw new Error('Offline');
    });

    let networkApi;
    function NetworkConsumer() {
      networkApi = useNetwork();
      return null;
    }

    let tree;
    await act(async () => {
      tree = renderer.create(
        <NetworkProvider>
          <NetworkConsumer />
        </NetworkProvider>,
      );
      await Promise.resolve();
    });

    await act(async () => {
      listener?.({ type: 'none', isConnected: false, isInternetReachable: false });
      jest.advanceTimersByTime(900);
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(networkApi.isOffline).toBe(true);

    // Recover connectivity via probe even if NetInfo.refresh still reports disconnected
    global.fetch = jest.fn(async () => ({ status: 204 }));
    let retryResult = false;
    await act(async () => {
      retryResult = await networkApi.retryConnection();
    });
    expect(retryResult).toBe(true);
    expect(networkApi.isOffline).toBe(false);

    act(() => {
      tree.unmount();
    });
  });
});

describe('Bangles Visual UI and Hand Try-On Simulator', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('presentBangle normalizes visual admin assets and price without fake specs', () => {
    const normalized = presentBangle({
      id: 'bangle-99',
      title: 'Kundan Gold Kada',
      price: 5500,
      category: 'kundan',
      motif: 'kundan',
      bandThickness: 'kada',
      images: ['https://ik.imagekit.io/ts/bangles/kundan.png'],
      overlayUrl: 'https://ik.imagekit.io/ts/bangles/kundan-wrist.png',
    });

    expect(normalized.id).toBe('bangle-99');
    expect(normalized.title).toBe('Kundan Gold Kada');
    expect(normalized.price).toBe('₹5,500');
    expect(normalized.numericPrice).toBe(5500);
    expect(normalized.category).toBe('kundan');
    expect(normalized.isAdminAsset).toBe(true);
    expect(normalized.overlayImage).toBeTruthy();
    expect(normalized.description).toBeUndefined();
  });

  test('BanglesProvider supports stacking, reordering, saving bangles, and rendering Hand Simulator', async () => {
    jest.spyOn(apiClient, 'apiCall').mockResolvedValue({ success: false });
    jest.spyOn(apiClient, 'restoreSession').mockResolvedValue(null);
    let bangleApi;

    function BangleConsumer() {
      bangleApi = useBangles();
      return null;
    }

    let tree;
    await act(async () => {
      tree = renderer.create(
        <SafeAreaProvider
          initialMetrics={{
            frame: { x: 0, y: 0, width: 390, height: 844 },
            insets: { top: 0, left: 0, right: 0, bottom: 0 },
          }}>
          <AuthProvider>
            <PopupProvider>
              <BanglesProvider>
                <BangleConsumer />
                <BangleHandCanvas />
                <BangleTryOnStudio />
              </BanglesProvider>
            </PopupProvider>
          </AuthProvider>
        </SafeAreaProvider>,
      );
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(bangleApi.bangles.length).toBeGreaterThan(0);
    expect(bangleApi.stack.length).toBe(1);

    act(() => {
      bangleApi.addBangleToStack('royal-kundan-kangan');
    });
    expect(bangleApi.stack.length).toBe(2);
    expect(bangleApi.stack[1].bangleId).toBe('royal-kundan-kangan');

    const secondUid = bangleApi.stack[1].uid;
    act(() => {
      bangleApi.moveSlot(secondUid, -1);
    });
    expect(bangleApi.stack[0].bangleId).toBe('royal-kundan-kangan');

    act(() => {
      bangleApi.toggleSavedBangle('royal-kundan-kangan');
      bangleApi.setSkinToneId('caramel');
      bangleApi.setWristSize('2.6');
      bangleApi.toggleSaveCurrentBangleLook();
    });

    expect(bangleApi.savedBangleItems.map((i) => i.id)).toContain('royal-kundan-kangan');
    expect(bangleApi.savedBangleLooks.length).toBe(1);
    expect(bangleApi.isCurrentBangleLookSaved).toBe(true);

    act(() => {
      bangleApi.applyPresetComposition(Array(12).fill('marigold-glass-choodi'));
    });
    expect(bangleApi.stack.length).toBe(MAX_WRIST_STACK);

    act(() => {
      bangleApi.undoStack();
    });
    expect(bangleApi.stack.length).toBe(2);

    act(() => {
      bangleApi.clearStack();
    });
    expect(bangleApi.stack.length).toBe(0);

    act(() => {
      tree.unmount();
    });
  });
});
