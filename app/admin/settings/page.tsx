"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminApiError, adminApi, readCsrfToken } from "@/lib/admin-api";

export default function AdminSettingsPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [profileImage, setProfileImage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    adminApi
      .getCurrentSession()
      .then((session: any) => {
        setDisplayName(session.user.displayName);
        setEmail(session.user.email);
        setProfileImage(session.user.profileImageUrl || "");
      })
      .catch((err: unknown) => {
        if (err instanceof AdminApiError && err.status === 401) {
          router.replace("/admin/login");
          return;
        }
        setError("Failed to load profile");
      })
      .finally(() => setIsLoading(false));
  }, [router]);

  async function handleProfileImageUpload(file: File) {
    setError("");
    setSuccess("");
    setIsUploading(true);
    const csrfToken = readCsrfToken();
    if (!csrfToken) {
      setError("Session expired. Please sign in again.");
      setIsUploading(false);
      return;
    }
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("visibility", "public");
      const apiBase = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:4000";
      const res = await fetch(`${apiBase}/api/admin/media`, {
        method: "POST",
        credentials: "include",
        headers: {
          "X-CSRF-Token": csrfToken,
        },
        body: formData,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error?.message || "Upload failed");
      }
      const data = await res.json();
      const url = data?.data?.publicUrl || "";
      if (url) {
        setProfileImage(url);
        setSuccess("Profile picture uploaded");
      } else {
        throw new Error("Upload succeeded but no URL returned");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to upload image");
    } finally {
      setIsUploading(false);
    }
  }

  async function handleProfileSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setIsSavingProfile(true);
    const csrfToken = readCsrfToken();
    if (!csrfToken) {
      setError("Session expired. Please sign in again.");
      setIsSavingProfile(false);
      return;
    }
    try {
      await adminApi.updateCurrentProfile(
        {
          displayName: displayName.trim(),
          email: email.trim(),
          profileImageUrl: profileImage.trim() || null,
        },
        csrfToken,
      );
      setSuccess("Profile updated successfully");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update profile");
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handlePasswordSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match");
      return;
    }
    setIsSavingPassword(true);
    const csrfToken = readCsrfToken();
    if (!csrfToken) {
      setError("Session expired. Please sign in again.");
      setIsSavingPassword(false);
      return;
    }
    try {
      await adminApi.updateCurrentPassword(
        {
          currentPassword,
          newPassword,
        },
        csrfToken,
      );
      setSuccess("Password updated successfully");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update password");
    } finally {
      setIsSavingPassword(false);
    }
  }

  if (isLoading) {
    return <div className="p-6">Loading...</div>;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="mb-6 text-2xl font-semibold text-midnight">Settings</h1>

      {error ? <p className="mb-4 text-sm text-error">{error}</p> : null}
      {success ? <p className="mb-4 text-sm text-emerald-700">{success}</p> : null}

      <form onSubmit={handleProfileSave} className="mb-8 rounded-lg border border-line bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-midnight">Profile</h2>
        <div className="mb-4">
          <label className="mb-1 block text-sm font-medium text-midnight">Profile Picture</label>
          {profileImage ? (
            <div className="mb-3">
              <img src={profileImage} alt="Profile" className="h-20 w-20 rounded-full object-cover" />
            </div>
          ) : null}
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                void handleProfileImageUpload(file);
              }
            }}
            className="w-full rounded-md border border-line px-3 py-2 text-sm"
            disabled={isUploading}
          />
          {isUploading ? <p className="mt-1 text-xs text-midnight/70">Uploading...</p> : null}
          <input
            type="url"
            value={profileImage}
            onChange={(e) => setProfileImage(e.target.value)}
            className="mt-2 w-full rounded-md border border-line px-3 py-2 text-sm"
            placeholder="https://example.com/photo.jpg or uploaded URL"
          />
        </div>
        <div className="mb-4">
          <label className="mb-1 block text-sm font-medium text-midnight">Full Name</label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full rounded-md border border-line px-3 py-2 text-sm"
            required
          />
        </div>
        <div className="mb-4">
          <label className="mb-1 block text-sm font-medium text-midnight">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-md border border-line px-3 py-2 text-sm"
            required
          />
        </div>
        <button
          type="submit"
          disabled={isSavingProfile}
          className="rounded-md bg-midnight px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {isSavingProfile ? "Saving..." : "Save Profile"}
        </button>
      </form>

      <form onSubmit={handlePasswordSave} className="rounded-lg border border-line bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-midnight">Change Password</h2>
        <div className="mb-4">
          <label className="mb-1 block text-sm font-medium text-midnight">Current Password</label>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full rounded-md border border-line px-3 py-2 text-sm"
            required
          />
        </div>
        <div className="mb-4">
          <label className="mb-1 block text-sm font-medium text-midnight">New Password</label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full rounded-md border border-line px-3 py-2 text-sm"
            required
          />
        </div>
        <div className="mb-4">
          <label className="mb-1 block text-sm font-medium text-midnight">Confirm New Password</label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full rounded-md border border-line px-3 py-2 text-sm"
            required
          />
        </div>
        <button
          type="submit"
          disabled={isSavingPassword}
          className="rounded-md bg-midnight px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {isSavingPassword ? "Updating..." : "Update Password"}
        </button>
      </form>
    </div>
  );
}
