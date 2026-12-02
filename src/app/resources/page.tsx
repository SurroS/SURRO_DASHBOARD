"use client";

import { useCallback, useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Eye, EyeOff, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import ProtectedRoute from "@/components/ProtectedRoute";
import MainLayout from "@/layouts/MainLayout";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/components/ui/use-toast";
import { resourceService, type Resource, type ResourcePayload } from "@/lib/api/resources";

const EMPTY: ResourcePayload = {
  title: "",
  author: "",
  category: "General",
  type: "article",
      sourceUrl: "",
  thumbnail: "",
  categoryColor: "#E8F0FE",
  isPublished: true,
};

function errorMessage(err: unknown, fallback: string) {
  if (err && typeof err === "object" && "response" in err) {
    const message = (err as { response?: { data?: { message?: unknown } } })
      .response?.data?.message;
    if (Array.isArray(message)) return message.join(", ");
    if (typeof message === "string") return message;
  }
  return fallback;
}

export default function ResourcesPage() {
  const { hasPermission } = useAuth();
  const { toast } = useToast();
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Resource | null>(null);
  const [form, setForm] = useState<ResourcePayload>(EMPTY);
  const [resourceFile, setResourceFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Resource | null>(null);
  const [deleting, setDeleting] = useState(false);

  const canManage =
    hasPermission("resources.manage") || hasPermission("user.edit");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await resourceService.listAdmin();
      setResources(Array.isArray(data) ? data : []);
    } catch {
      toast({
        title: "Could not load resources",
        description: "Please refresh and try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY);
    setResourceFile(null);
    setThumbnailFile(null);
    setFormError(null);
    setDialogOpen(true);
  };

  const openEdit = (resource: Resource) => {
    setEditing(resource);
    setForm({
      title: resource.title,
      author: resource.author,
      category: resource.category,
      type: resource.type,
      sourceUrl: resource.sourceUrl ?? "",
      thumbnail: resource.thumbnail ?? "",
      categoryColor: resource.categoryColor ?? "#E8F0FE",
      isPublished: resource.isPublished,
    });
    setResourceFile(null);
    setThumbnailFile(null);
    setFormError(null);
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    setFormError(null);
    const title = form.title.trim();
    const author = form.author.trim();
    const category = form.category.trim();
    if (!title || !author || !category) {
      setFormError("Title, author and category are required.");
      return;
    }
    let sourceUrl = form.sourceUrl?.trim() ?? "";
    let thumbnail = form.thumbnail?.trim() ?? "";
    let uploadedResource = false;
    let uploadedThumbnail = false;
    if (resourceFile || thumbnailFile) {
      try {
        const uploaded = await resourceService.upload(
          resourceFile ?? undefined,
          thumbnailFile ?? undefined,
        );
        sourceUrl = uploaded.sourceUrl ?? sourceUrl;
        thumbnail = uploaded.thumbnailPath ?? uploaded.thumbnail ?? thumbnail;
        uploadedResource = Boolean(uploaded.sourceUrl);
        uploadedThumbnail = Boolean(uploaded.thumbnailPath);
      } catch (err: unknown) {
        setFormError(errorMessage(err, "Could not upload the resource file."));
        return;
      }
    }
    if (!sourceUrl) {
      setFormError("A source URL is required for every resource.");
      return;
    }
    if (sourceUrl && !uploadedResource) {
      try {
        const url = new URL(sourceUrl);
        if (!["http:", "https:"].includes(url.protocol)) throw new Error("bad protocol");
      } catch {
        setFormError("Source URL must be a full https link to Google Storage, YouTube, or an article.");
        return;
      }
    }
    if (thumbnail && !uploadedThumbnail) {
      try {
        const url = new URL(thumbnail);
        if (!["http:", "https:"].includes(url.protocol)) throw new Error("bad protocol");
      } catch {
        setFormError("Thumbnail must be a full https image URL.");
        return;
      }
    }

    const payload: ResourcePayload = {
      ...form,
      title,
      author,
      category,
      sourceUrl,
      thumbnail: thumbnail || undefined,
    };

    setSaving(true);
    try {
      if (editing) {
        await resourceService.update(editing.id, payload);
        toast({ title: "Resource updated", description: `${title} saved.` });
      } else {
        await resourceService.create(payload);
        toast({ title: "Resource added", description: `${title} is available to users.` });
      }
      setDialogOpen(false);
      void load();
    } catch (err: unknown) {
      setFormError(errorMessage(err, "Could not save the resource. No changes were applied."));
    } finally {
      setSaving(false);
    }
  };

  const toggleVisibility = async (resource: Resource) => {
    try {
      await resourceService.update(resource.id, { isPublished: !resource.isPublished });
      toast({
        title: resource.isPublished ? "Resource hidden" : "Resource published",
        description: resource.isPublished
          ? `${resource.title} is no longer shown in the app.`
          : `${resource.title} is now shown in the app.`,
      });
      void load();
    } catch (err: unknown) {
      toast({
        title: "Could not change visibility",
        description: errorMessage(err, "Please try again."),
        variant: "destructive",
      });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await resourceService.remove(deleteTarget.id);
      toast({ title: "Resource deleted", description: `${deleteTarget.title} removed.` });
      setDeleteTarget(null);
      void load();
    } catch (err: unknown) {
      toast({
        title: "Deletion failed",
        description: errorMessage(err, "The resource is unchanged."),
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  };

  const filtered = resources.filter((r) => {
    const q = search.toLowerCase();
    return (
      !q ||
      r.title.toLowerCase().includes(q) ||
      r.author.toLowerCase().includes(q) ||
      r.category.toLowerCase().includes(q) ||
      r.type.includes(q)
    );
  });

  const published = resources.filter((r) => r.isPublished).length;

  return (
    <ProtectedRoute>
      <MainLayout>
        <div className="space-y-6 p-6 lg:p-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold mb-1">Resources</h1>
          <p className="text-muted-foreground">
            Images, PDFs and YouTube videos shared with users in the app
          </p>
        </div>
        {canManage && (
          <Button onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Add resource
          </Button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Total resources", value: resources.length },
          { label: "Visible in app", value: published },
          { label: "Hidden", value: resources.length - published },
        ].map((stat) => (
          <Card key={stat.label}>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">{stat.label}</p>
              <p className="text-2xl font-bold">{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Input
        placeholder="Search by title, author, category or type"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-dashed py-12 text-center">
          <p className="font-medium">
            {resources.length === 0
              ? "No resources have been added yet"
              : "No resources match your search"}
          </p>
          {resources.length === 0 && (
            <p className="mt-1 text-sm text-muted-foreground">
              Add a Google Storage PDF, an image, an article link or a YouTube video.
            </p>
          )}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((resource) => (
            <Card key={resource.id}>
              <CardContent className="pt-6 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium truncate">{resource.title}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {resource.author} · {resource.category}
                    </p>
                  </div>
                  <Badge variant={resource.isPublished ? "default" : "secondary"}>
                    {resource.isPublished ? "Visible" : "Hidden"}
                  </Badge>
                </div>

                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Badge variant="outline">{resource.type.toUpperCase()}</Badge>
                  {resource.videoId && <span className="truncate">YouTube {resource.videoId}</span>}
                </div>

                {resource.sourceUrl && (
                  <p className="truncate text-xs text-muted-foreground">
                    {resource.sourceUrl}
                  </p>
                )}

                {canManage && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void toggleVisibility(resource)}
                    >
                      {resource.isPublished ? (
                        <>
                          <EyeOff className="mr-1 h-3.5 w-3.5" /> Hide
                        </>
                      ) : (
                        <>
                          <Eye className="mr-1 h-3.5 w-3.5" /> Publish
                        </>
                      )}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => openEdit(resource)}>
                      <Pencil className="mr-1 h-3.5 w-3.5" /> Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-red-600"
                      onClick={() => setDeleteTarget(resource)}
                    >
                      <Trash2 className="mr-1 h-3.5 w-3.5" /> Delete
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit resource" : "Add resource"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="resource-title">Title *</Label>
              <Input
                id="resource-title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="resource-author">Author *</Label>
                <Input
                  id="resource-author"
                  value={form.author}
                  onChange={(e) => setForm({ ...form, author: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="resource-category">Category *</Label>
                <Input
                  id="resource-category"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="resource-type">Type *</Label>
              <Select
                value={form.type}
                onValueChange={(v) => setForm({ ...form, type: v as Resource["type"] })}
              >
                <SelectTrigger id="resource-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="article">Article / link</SelectItem>
                  <SelectItem value="video">YouTube video</SelectItem>
                  <SelectItem value="pdf">PDF document</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
               <Label htmlFor="resource-source">Source link *</Label>
               <Input
                 id="resource-source"
                placeholder="https://storage.googleapis.com/bucket/file.pdf"
                value={form.sourceUrl}
                 onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })}
               />
               <Input
                 type="file"
                 accept={
                   form.type === "video"
                     ? "video/mp4,video/webm,video/quicktime"
                     : "application/pdf,image/jpeg,image/png,image/webp"
                 }
                 onChange={(e) => {
                   setResourceFile(e.target.files?.[0] ?? null);
                   if (e.target.files?.[0]) setForm({ ...form, sourceUrl: "" });
                 }}
               />
               {resourceFile && (
                 <p className="text-xs text-muted-foreground">
                   Selected file: {resourceFile.name}
                 </p>
               )}
              <p className="text-xs text-muted-foreground">
                Google Cloud Storage object URL, YouTube watch/share link, or article URL.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="resource-thumbnail">Thumbnail image URL</Label>
               <Input
                 id="resource-thumbnail"
                placeholder="https://storage.googleapis.com/bucket/cover.png"
                value={form.thumbnail}
                 onChange={(e) => setForm({ ...form, thumbnail: e.target.value })}
               />
               <Input
                 type="file"
                 accept="image/jpeg,image/png,image/webp"
                 onChange={(e) => {
                   setThumbnailFile(e.target.files?.[0] ?? null);
                   if (e.target.files?.[0]) setForm({ ...form, thumbnail: "" });
                 }}
               />
               {thumbnailFile && (
                 <p className="text-xs text-muted-foreground">
                   Selected thumbnail: {thumbnailFile.name}
                 </p>
               )}
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id="resource-published"
                checked={form.isPublished}
                onCheckedChange={(v) => setForm({ ...form, isPublished: v === true })}
              />
              <Label htmlFor="resource-published">Visible in the app</Label>
            </div>

            {formError && <p className="text-sm text-red-600">{formError}</p>}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={() => void handleSubmit()} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {editing ? "Save changes" : "Add resource"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {deleteTarget && (
        <Dialog open={Boolean(deleteTarget)} onOpenChange={() => setDeleteTarget(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Delete resource</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-muted-foreground">
              &quot;{deleteTarget.title}&quot; will be removed from the app. This cannot be undone.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={() => void handleDelete()}
                disabled={deleting}
              >
                {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Delete
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
        </div>
      </MainLayout>
    </ProtectedRoute>
  );
}
