import React from 'react';
import renderer, { act } from 'react-test-renderer';
import NetInfo from '@react-native-community/netinfo';
import { CartProvider, useCart } from '../src/context/cartContext';
import { PopupProvider, usePopup } from '../src/context/popupContext';
import { OrdersProvider, useOrders } from '../src/context/ordersContext';
import { NetworkProvider, probeInternet, useNetwork } from '../src/context/networkContext';
import { originalMediaUrl } from '../src/api/media';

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
        onConfirm: () => {},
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
      return () => {};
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
      return () => {};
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
