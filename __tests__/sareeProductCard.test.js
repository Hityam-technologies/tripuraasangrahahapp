import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { Image, ScrollView, StyleSheet, Text } from 'react-native';
import SareeProductCard from '../src/components/sareeProductCard';

describe('SareeProductCard UI', () => {
  const sampleProduct = {
    id: 'saree-201',
    title: 'Kanjeevaram Crimson Bridal Silk',
    fabric: 'Silk',
    zari: 'Gold Zari',
    price: '₹42,000',
    image: { uri: 'https://ik.imagekit.io/ts/sarees/cover.jpg?tr=f-jpg,w-900,c-at_max,q-80' },
    images: [
      { uri: 'https://ik.imagekit.io/ts/sarees/cover.jpg?tr=f-jpg,w-900,c-at_max,q-80' },
      { uri: 'https://ik.imagekit.io/ts/sarees/pallu.jpg?tr=f-jpg,w-900,c-at_max,q-80' },
      { uri: 'https://ik.imagekit.io/ts/sarees/border.jpg?tr=f-jpg,w-900,c-at_max,q-80' },
    ],
  };

  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  function collectTexts(root) {
    return root
      .findAllByType(Text)
      .map((node) => {
        const children = node.props.children;
        return Array.isArray(children) ? children.join('') : String(children ?? '');
      });
  }

  test('renders tall 0.68 single-image heritage frame with only price and Try On and isolates taps', () => {
    const onPress = jest.fn();
    const onTryOn = jest.fn();
    const onToggleWishlist = jest.fn();
    let tree;
    act(() => {
      tree = renderer.create(
        <SareeProductCard
          product={sampleProduct}
          cardWidth={172}
          onPress={onPress}
          onTryOn={onTryOn}
          onToggleWishlist={onToggleWishlist}
        />,
      );
    });

    const images = tree.root.findAllByType(Image);
    expect(images).toHaveLength(1);
    expect(images[0].props.source).toEqual(sampleProduct.image);
    expect(tree.root.findAllByType(ScrollView)).toHaveLength(0);

    const hasTallFrame = tree.root
      .findAll((node) => {
        const flat = StyleSheet.flatten(node.props?.style);
        return flat && flat.aspectRatio === 0.68;
      })
      .length > 0;
    expect(hasTallFrame).toBe(true);

    const renderedTexts = collectTexts(tree.root);
    expect(renderedTexts).not.toContain(sampleProduct.title);
    expect(renderedTexts).not.toContain('Silk  •  Gold Zari');
    expect(renderedTexts).not.toContain('1 / 3');
    expect(renderedTexts).toContain('₹42,000');
    expect(renderedTexts).toContain('Try On');

    act(() => {
      tree.root.findByProps({ accessibilityLabel: 'Try On saree' }).props.onPress();
    });
    expect(onTryOn).toHaveBeenCalledTimes(1);
    expect(onTryOn).toHaveBeenCalledWith(sampleProduct);
    expect(onPress).not.toHaveBeenCalled();

    act(() => {
      tree.root.findByProps({ accessibilityLabel: `View ${sampleProduct.title}` }).props.onPress();
      tree.root.findByProps({ accessibilityLabel: 'Save to wardrobe' }).props.onPress();
    });
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onPress).toHaveBeenCalledWith(sampleProduct);
    expect(onToggleWishlist).toHaveBeenCalledWith(sampleProduct.id);

    act(() => {
      tree.unmount();
    });
  });

  test('uses 0.92 frame ratio in wide mode and supports wardrobe remove strip', () => {
    const onRemoveFromWishlist = jest.fn();
    let tree;
    act(() => {
      tree = renderer.create(
        <SareeProductCard
          product={sampleProduct}
          cardWidth={340}
          showRemoveButton={true}
          onRemoveFromWishlist={onRemoveFromWishlist}
        />,
      );
    });

    const hasWideFrame = tree.root
      .findAll((node) => {
        const flat = StyleSheet.flatten(node.props?.style);
        return flat && flat.aspectRatio === 0.92;
      })
      .length > 0;
    expect(hasWideFrame).toBe(true);

    act(() => {
      tree.root.findByProps({ accessibilityLabel: 'Remove from Wishlist' }).props.onPress();
    });
    expect(onRemoveFromWishlist).toHaveBeenCalledWith(sampleProduct.id);

    act(() => {
      tree.unmount();
    });
  });
});
