/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as admin from "../admin.js";
import type * as ads from "../ads.js";
import type * as agoraToken from "../agoraToken.js";
import type * as auctions from "../auctions.js";
import type * as chat from "../chat.js";
import type * as config from "../config.js";
import type * as contracts from "../contracts.js";
import type * as notifications from "../notifications.js";
import type * as otp_actions from "../otp/actions.js";
import type * as otp_mutations from "../otp/mutations.js";
import type * as otp_queries from "../otp/queries.js";
import type * as reviews from "../reviews.js";
import type * as sellerProfile from "../sellerProfile.js";
import type * as streamChat from "../streamChat.js";
import type * as streams from "../streams.js";
import type * as subscriptions from "../subscriptions.js";
import type * as users from "../users.js";
import type * as verification from "../verification.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  admin: typeof admin;
  ads: typeof ads;
  agoraToken: typeof agoraToken;
  auctions: typeof auctions;
  chat: typeof chat;
  config: typeof config;
  contracts: typeof contracts;
  notifications: typeof notifications;
  "otp/actions": typeof otp_actions;
  "otp/mutations": typeof otp_mutations;
  "otp/queries": typeof otp_queries;
  reviews: typeof reviews;
  sellerProfile: typeof sellerProfile;
  streamChat: typeof streamChat;
  streams: typeof streams;
  subscriptions: typeof subscriptions;
  users: typeof users;
  verification: typeof verification;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
