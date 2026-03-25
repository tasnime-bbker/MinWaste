import { gql } from 'apollo-angular';

export const GET_ANNONCES = gql`
  query GetAnnonces {
    annonces {
      id
      ownerId
      title
      description
      category
      photos
      location {
        lat
        lng
        addr
      }
      status
      fraudScore
      createdAt
      expiresAt
      quantity
      priceType
      priceValue
      owner {
        id
        displayName
        email
        points
        badges
        fraudScore
      }
      ownerReviews {
        id
        rating
        comment
        createdAt
        reviewerName
      }
    }
  }
`;

export const GET_ANNONCE_BY_ID = gql`
  query GetAnnonce($id: String!) {
    annonce(id: $id) {
      id
      ownerId
      title
      description
      category
      photos
      location {
        lat
        lng
        addr
      }
      status
      fraudScore
      createdAt
      expiresAt
      quantity
      priceType
      priceValue
      owner {
        id
        displayName
        email
        points
        badges
        fraudScore
      }
      ownerReviews {
        id
        rating
        comment
        createdAt
        reviewerName
      }
    }
  }
`;

export const GET_ANNONCES_BY_CATEGORY = gql`
  query GetAnnoncesByCategory($category: String!) {
    annoncesByCategory(category: $category) {
      id
      ownerId
      title
      description
      category
      photos
      location {
        lat
        lng
        addr
      }
      status
      fraudScore
      createdAt
      expiresAt
      quantity
      priceType
      priceValue
      owner {
        id
        displayName
        email
        points
        badges
        fraudScore
      }
      ownerReviews {
        id
        rating
        comment
        createdAt
        reviewerName
      }
    }
  }
`;

export const GET_ANNONCES_BY_STATUS = gql`
  query GetAnnoncesByStatus($status: ItemStatus!) {
    annoncesByStatus(status: $status) {
      id
      ownerId
      title
      description
      category
      photos
      location {
        lat
        lng
        addr
      }
      status
      fraudScore
      createdAt
      expiresAt
      quantity
      priceType
      priceValue
      owner {
        id
        displayName
        email
        points
        badges
        fraudScore
      }
      ownerReviews {
        id
        rating
        comment
        createdAt
        reviewerName
      }
    }
  }
`;

export const GET_ANNONCES_BY_OWNER_ID = gql`
  query GetAnnoncesByOwnerId($ownerId: String!) {
    annoncesByOwnerId(ownerId: $ownerId) {
      id
      ownerId
      title
      description
      category
      photos
      location {
        lat
        lng
        addr
      }
      status
      fraudScore
      createdAt
      expiresAt
      quantity
      priceType
      priceValue
      owner {
        id
        displayName
        email
        points
        badges
        fraudScore
      }
      ownerReviews {
        id
        rating
        comment
        createdAt
        reviewerName
      }
    }
  }
`;
