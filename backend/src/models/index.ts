import { AdminPasswordResetToken } from "./admin-password-reset-token.js";
import { AdminInvitation } from "./admin-invitation.js";
import { AdminSession } from "./admin-session.js";
import { AdminUser } from "./admin-user.js";
import { Article } from "./article.js";
import { ArticleAlertSent } from "./article-alert-sent.js";
import { ArticleTag } from "./article-tag.js";
import { AuditLog } from "./audit-log.js";
import { Category } from "./category.js";
import { Comment } from "./comment.js";
import { ConversationMessage } from "./conversation-message.js";
import { EmailSubscription } from "./email-subscription.js";
import { EmailSuppression } from "./email-suppression.js";
import { Guest } from "./guest.js";
import { GuestConversation } from "./guest-conversation.js";
import { GuestLike } from "./guest-like.js";
import { MagazineEdition } from "./magazine-edition.js";
import { MediaAsset } from "./media-asset.js";
import { Notification } from "./notification.js";
import { Role } from "./role.js";
import { SubscriptionCategory } from "./subscription-category.js";
import { SubscriptionToken } from "./subscription-token.js";
import { Tag } from "./tag.js";

Role.hasMany(AdminUser, { foreignKey: "roleId", as: "adminUsers" });
AdminUser.belongsTo(Role, { foreignKey: "roleId", as: "role" });

AdminUser.hasMany(AdminInvitation, {
  foreignKey: "invitedById",
  as: "sentInvitations",
});
AdminInvitation.belongsTo(AdminUser, {
  foreignKey: "invitedById",
  as: "invitedBy",
});

AdminUser.hasMany(Article, { foreignKey: "authorId", as: "articles" });
Article.belongsTo(AdminUser, { foreignKey: "authorId", as: "author" });

AdminUser.hasMany(MediaAsset, {
  foreignKey: "uploadedById",
  as: "uploadedMedia",
});
MediaAsset.belongsTo(AdminUser, {
  foreignKey: "uploadedById",
  as: "uploadedBy",
});

AdminUser.hasMany(MagazineEdition, {
  foreignKey: "createdById",
  as: "createdMagazines",
});
MagazineEdition.belongsTo(AdminUser, {
  foreignKey: "createdById",
  as: "createdBy",
});

AdminUser.hasMany(Comment, {
  foreignKey: "moderatedById",
  as: "moderatedComments",
});
Comment.belongsTo(AdminUser, {
  foreignKey: "moderatedById",
  as: "moderatedBy",
});

AdminUser.hasMany(GuestConversation, {
  foreignKey: "assignedToId",
  as: "assignedConversations",
});
GuestConversation.belongsTo(AdminUser, {
  foreignKey: "assignedToId",
  as: "assignedTo",
});

AdminUser.hasMany(ConversationMessage, {
  foreignKey: "senderAdminId",
  as: "sentMessages",
});
ConversationMessage.belongsTo(AdminUser, {
  foreignKey: "senderAdminId",
  as: "senderAdmin",
});

AdminUser.hasMany(Notification, {
  foreignKey: "recipientId",
  as: "notifications",
});
Notification.belongsTo(AdminUser, {
  foreignKey: "recipientId",
  as: "recipient",
});

AdminUser.hasMany(AuditLog, { foreignKey: "actorId", as: "auditLogs" });
AuditLog.belongsTo(AdminUser, { foreignKey: "actorId", as: "actor" });

AdminUser.hasMany(AdminSession, {
  foreignKey: "adminUserId",
  as: "sessions",
});
AdminSession.belongsTo(AdminUser, {
  foreignKey: "adminUserId",
  as: "adminUser",
});

AdminUser.hasMany(AdminPasswordResetToken, {
  foreignKey: "adminUserId",
  as: "passwordResetTokens",
});
AdminPasswordResetToken.belongsTo(AdminUser, {
  foreignKey: "adminUserId",
  as: "adminUser",
});

MediaAsset.hasMany(Article, {
  foreignKey: "featuredMediaId",
  as: "featuredArticles",
});
Article.belongsTo(MediaAsset, {
  foreignKey: "featuredMediaId",
  as: "featuredMedia",
});

MediaAsset.hasMany(MagazineEdition, {
  foreignKey: "coverMediaId",
  as: "magazineCovers",
});
MagazineEdition.belongsTo(MediaAsset, {
  foreignKey: "coverMediaId",
  as: "coverMedia",
});

MediaAsset.hasMany(MagazineEdition, {
  foreignKey: "fileMediaId",
  as: "magazineFiles",
});
MagazineEdition.belongsTo(MediaAsset, {
  foreignKey: "fileMediaId",
  as: "fileMedia",
});

Category.hasMany(Article, { foreignKey: "categoryId", as: "articles" });
Article.belongsTo(Category, { foreignKey: "categoryId", as: "category" });

Article.belongsToMany(Tag, {
  through: ArticleTag,
  foreignKey: "articleId",
  otherKey: "tagId",
  as: "tags",
});
Tag.belongsToMany(Article, {
  through: ArticleTag,
  foreignKey: "tagId",
  otherKey: "articleId",
  as: "articles",
});

Article.hasMany(Comment, { foreignKey: "articleId", as: "comments" });
Comment.belongsTo(Article, { foreignKey: "articleId", as: "article" });

Article.hasMany(ArticleAlertSent, {
  foreignKey: "articleId",
  as: "alertsSent",
});
ArticleAlertSent.belongsTo(Article, {
  foreignKey: "articleId",
  as: "article",
});

EmailSubscription.hasMany(ArticleAlertSent, {
  foreignKey: "subscriptionId",
  as: "alertsSent",
});
ArticleAlertSent.belongsTo(EmailSubscription, {
  foreignKey: "subscriptionId",
  as: "subscription",
});

Article.hasMany(GuestLike, { foreignKey: "articleId", as: "likes" });
GuestLike.belongsTo(Article, { foreignKey: "articleId", as: "article" });

Guest.hasMany(Comment, { foreignKey: "guestId", as: "comments" });
Comment.belongsTo(Guest, { foreignKey: "guestId", as: "guest" });

Guest.hasMany(GuestLike, { foreignKey: "guestId", as: "likes" });
GuestLike.belongsTo(Guest, { foreignKey: "guestId", as: "guest" });

GuestConversation.hasMany(ConversationMessage, {
  foreignKey: "conversationId",
  as: "messages",
});
ConversationMessage.belongsTo(GuestConversation, {
  foreignKey: "conversationId",
  as: "conversation",
});

EmailSubscription.belongsToMany(Category, {
  through: SubscriptionCategory,
  foreignKey: "subscriptionId",
  otherKey: "categoryId",
  as: "categories",
});
Category.belongsToMany(EmailSubscription, {
  through: SubscriptionCategory,
  foreignKey: "categoryId",
  otherKey: "subscriptionId",
  as: "subscriptions",
});

EmailSubscription.hasMany(SubscriptionToken, {
  foreignKey: "subscriptionId",
  as: "tokens",
});
SubscriptionToken.belongsTo(EmailSubscription, {
  foreignKey: "subscriptionId",
  as: "subscription",
});

export {
  AdminPasswordResetToken,
  AdminInvitation,
  AdminSession,
  AdminUser,
  Article,
  ArticleAlertSent,
  ArticleTag,
  AuditLog,
  Category,
  Comment,
  ConversationMessage,
  EmailSubscription,
  EmailSuppression,
  Guest,
  GuestConversation,
  GuestLike,
  MagazineEdition,
  MediaAsset,
  Notification,
  Role,
  SubscriptionCategory,
  SubscriptionToken,
  Tag,
};

export const models = {
  AdminPasswordResetToken,
  AdminInvitation,
  AdminSession,
  AdminUser,
  Article,
  ArticleAlertSent,
  ArticleTag,
  AuditLog,
  Category,
  Comment,
  ConversationMessage,
  EmailSubscription,
  EmailSuppression,
  Guest,
  GuestConversation,
  GuestLike,
  MagazineEdition,
  MediaAsset,
  Notification,
  Role,
  SubscriptionCategory,
  SubscriptionToken,
  Tag,
};

export { ContentView } from "./content-view.js";

export { ContentShare } from "./content-share.js";
