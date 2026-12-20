/**
 * Storefront API documents. Plain strings keep the bundle free of a GraphQL
 * client; fragments are composed by concatenation.
 */

const MONEY = /* GraphQL */ `
  fragment MoneyFields on MoneyV2 {
    amount
    currencyCode
  }
`;

const IMAGE = /* GraphQL */ `
  fragment ImageFields on Image {
    url
    width
    height
  }
`;

const PRODUCT_CARD = /* GraphQL */ `
  fragment ProductCard on Product {
    id
    handle
    title
    productType
    tags
    availableForSale
    createdAt
    priceRange {
      minVariantPrice {
        ...MoneyFields
      }
      maxVariantPrice {
        ...MoneyFields
      }
    }
    options(first: 3) {
      name
      optionValues {
        name
      }
    }
    images(first: 3) {
      nodes {
        ...ImageFields
      }
    }
    variants(first: 25) {
      nodes {
        id
        title
        availableForSale
        sku
        price {
          ...MoneyFields
        }
        compareAtPrice {
          ...MoneyFields
        }
        selectedOptions {
          name
          value
        }
      }
    }
  }
  ${MONEY}
  ${IMAGE}
`;

const PRODUCT_FULL = /* GraphQL */ `
  fragment ProductFull on Product {
    ...ProductCard
    description
    descriptionHtml
    vendor
    updatedAt
    seo {
      title
      description
    }
    gallery: images(first: 8) {
      nodes {
        ...ImageFields
      }
    }
    allVariants: variants(first: 100) {
      nodes {
        id
        title
        image {
          url
        }
        availableForSale
        sku
        price {
          ...MoneyFields
        }
        compareAtPrice {
          ...MoneyFields
        }
        selectedOptions {
          name
          value
        }
      }
    }
    collections(first: 3) {
      nodes {
        handle
        title
      }
    }
  }
  ${PRODUCT_CARD}
`;

const COLLECTION = /* GraphQL */ `
  fragment CollectionFields on Collection {
    id
    handle
    title
    description
    updatedAt
    image {
      ...ImageFields
    }
  }
`;

export const COLLECTIONS_QUERY = /* GraphQL */ `
  query Collections {
    collections(first: 20) {
      nodes {
        ...CollectionFields
      }
    }
  }
  ${COLLECTION}
  ${IMAGE}
`;

export const COLLECTION_QUERY = /* GraphQL */ `
  query Collection($handle: String!) {
    collection(handle: $handle) {
      ...CollectionFields
    }
  }
  ${COLLECTION}
  ${IMAGE}
`;

export const COLLECTION_PRODUCTS_QUERY = /* GraphQL */ `
  query CollectionProducts(
    $handle: String!
    $first: Int!
    $sortKey: ProductCollectionSortKeys!
    $reverse: Boolean!
    $filters: [ProductFilter!]
  ) {
    collection(handle: $handle) {
      products(first: $first, sortKey: $sortKey, reverse: $reverse, filters: $filters) {
        nodes {
          ...ProductCard
        }
      }
    }
  }
  ${PRODUCT_CARD}
`;

export const PRODUCTS_QUERY = /* GraphQL */ `
  query Products($first: Int!, $sortKey: ProductSortKeys!, $reverse: Boolean!) {
    products(first: $first, sortKey: $sortKey, reverse: $reverse) {
      nodes {
        ...ProductCard
      }
    }
  }
  ${PRODUCT_CARD}
`;

export const PRODUCT_QUERY = /* GraphQL */ `
  query Product($handle: String!) {
    product(handle: $handle) {
      ...ProductFull
    }
  }
  ${PRODUCT_FULL}
`;

export const PRODUCT_HANDLES_QUERY = /* GraphQL */ `
  query ProductHandles {
    products(first: 250) {
      nodes {
        handle
        updatedAt
      }
    }
  }
`;

export const RECOMMENDATIONS_QUERY = /* GraphQL */ `
  query Recommendations($handle: String!) {
    productRecommendations(productHandle: $handle, intent: RELATED) {
      ...ProductCard
    }
  }
  ${PRODUCT_CARD}
`;

export const SEARCH_QUERY = /* GraphQL */ `
  query Search($query: String!, $first: Int!, $sortKey: SearchSortKeys!, $reverse: Boolean!) {
    search(query: $query, first: $first, types: PRODUCT, sortKey: $sortKey, reverse: $reverse) {
      totalCount
      nodes {
        ... on Product {
          ...ProductCard
        }
      }
    }
  }
  ${PRODUCT_CARD}
`;

export const PREDICTIVE_SEARCH_QUERY = /* GraphQL */ `
  query PredictiveSearch($query: String!) {
    predictiveSearch(query: $query, limit: 6, limitScope: EACH, types: [PRODUCT, COLLECTION]) {
      products {
        handle
        title
        priceRange {
          minVariantPrice {
            ...MoneyFields
          }
        }
        featuredImage {
          ...ImageFields
        }
      }
      collections {
        handle
        title
      }
    }
  }
  ${MONEY}
  ${IMAGE}
`;

/* ----------------------------------------------------------------- Cart */

const CART = /* GraphQL */ `
  fragment CartFields on Cart {
    id
    checkoutUrl
    totalQuantity
    cost {
      subtotalAmount {
        ...MoneyFields
      }
    }
    lines(first: 100) {
      nodes {
        id
        quantity
        cost {
          amountPerQuantity {
            ...MoneyFields
          }
          totalAmount {
            ...MoneyFields
          }
        }
        merchandise {
          ... on ProductVariant {
            id
            title
            selectedOptions {
              name
              value
            }
            image {
              ...ImageFields
            }
            product {
              handle
              title
            }
          }
        }
      }
    }
  }
  ${MONEY}
  ${IMAGE}
`;

const USER_ERRORS = /* GraphQL */ `
  userErrors { field message }
`;

export const CART_QUERY = /* GraphQL */ `
  query Cart($id: ID!) {
    cart(id: $id) {
      ...CartFields
    }
  }
  ${CART}
`;

export const CART_CREATE_MUTATION = /* GraphQL */ `
  mutation CartCreate($lines: [CartLineInput!]!) {
    cartCreate(input: { lines: $lines }) {
      cart { ...CartFields }
      ${USER_ERRORS}
    }
  }
  ${CART}
`;

export const CART_LINES_ADD_MUTATION = /* GraphQL */ `
  mutation CartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!) {
    cartLinesAdd(cartId: $cartId, lines: $lines) {
      cart { ...CartFields }
      ${USER_ERRORS}
    }
  }
  ${CART}
`;

export const CART_LINES_UPDATE_MUTATION = /* GraphQL */ `
  mutation CartLinesUpdate($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
    cartLinesUpdate(cartId: $cartId, lines: $lines) {
      cart { ...CartFields }
      ${USER_ERRORS}
    }
  }
  ${CART}
`;

export const CART_LINES_REMOVE_MUTATION = /* GraphQL */ `
  mutation CartLinesRemove($cartId: ID!, $lineIds: [ID!]!) {
    cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
      cart { ...CartFields }
      ${USER_ERRORS}
    }
  }
  ${CART}
`;
