"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Edit3, PowerOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  AVAILABLE_DEPARTMENT_ICONS,
  DepartmentIcon,
} from "@/components/departments/department-icon";
import type { Department } from "@/types/vonmed";

export default function AdminDepartmentsPage() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Department | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [icon, setIcon] = useState("Stethoscope");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [deactivateTarget, setDeactivateTarget] = useState<Department | null>(
    null
  );

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["departments", "admin"],
    queryFn: () =>
      apiFetch<{ departments: Department[] }>(
        "/departments?includeInactive=true"
      ),
  });

  const openCreate = () => {
    setEditing(null);
    setName("");
    setSlug("");
    setIcon("Stethoscope");
    setDescription("");
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (dept: Department) => {
    setEditing(dept);
    setName(dept.name);
    setSlug(dept.slug);
    setIcon(dept.icon);
    setDescription(dept.description);
    setIsActive(dept.isActive);
    setModalOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name: name.trim(),
        slug: slug.trim(),
        icon,
        description: description.trim(),
        isActive,
      };
      if (editing) {
        return apiFetch(`/departments/${editing._id}`, {
          method: "PATCH",
          body: payload,
        });
      }
      return apiFetch("/departments", {
        method: "POST",
        body: payload,
      });
    },
    onSuccess: () => {
      toast.success(
        editing ? "Department updated." : "Department created."
      );
      setModalOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["departments"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deactivateMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/departments/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Department deactivated.");
      setDeactivateTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["departments"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const departments = data?.departments ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-foreground">
            Medical Departments & Categories
          </h2>
          <p className="text-xs text-muted">
            Manage active specialties shown in search, home directory, and AI
            triage.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Create Department
        </Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-72 rounded-2xl" />
      ) : isError ? (
        <div className="rounded-2xl border border-border bg-surface p-8 text-center">
          <p className="text-sm text-muted">
            Unable to load departments right now.
          </p>
          <Button variant="outline" className="mt-3" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : departments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center">
          <p className="font-display text-base font-semibold text-foreground">
            No departments configured yet
          </p>
          <p className="mt-1 text-sm text-muted">
            Create your first specialty so specialists can be listed.
          </p>
          <Button className="mt-4" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Create Department
          </Button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-surface">
          <div className="overflow-x-auto">
            <table className="responsive-table w-full text-left text-sm">
              <thead className="border-b border-border bg-background/60 text-xs uppercase text-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Department</th>
                  <th className="px-4 py-3 font-semibold">Slug</th>
                  <th className="px-4 py-3 font-semibold">Specialists</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {departments.map((dept) => (
                  <tr key={dept._id}>
                    <td data-label="Department" className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                          <DepartmentIcon name={dept.icon} className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-semibold text-foreground">
                            {dept.name}
                          </p>
                          <p className="line-clamp-1 max-w-md text-xs text-muted">
                            {dept.description}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td data-label="Slug" className="px-4 py-3 font-mono text-xs text-muted">
                      {dept.slug}
                    </td>
                    <td data-label="Specialists" className="px-4 py-3 text-sm font-medium">
                      {dept.doctorCount ?? 0}
                    </td>
                    <td data-label="Status" className="px-4 py-3">
                      <Badge variant={dept.isActive ? "success" : "outline"}>
                        {dept.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </td>
                    <td data-label="Actions" className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openEdit(dept)}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        {dept.isActive && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-danger hover:bg-danger/5"
                            onClick={() => setDeactivateTarget(dept)}
                          >
                            <PowerOff className="h-3.5 w-3.5" />
                            Deactivate
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Department" : "Create Department"}
            </DialogTitle>
            <DialogDescription>
              Configure specialty naming, slug, Lucide icon, and availability.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveMutation.mutate();
            }}
            className="space-y-4"
          >
            <div>
              <Label htmlFor="dept-name">Department Name</Label>
              <Input
                id="dept-name"
                value={name}
                onChange={(e) => {
                  const val = e.target.value;
                  setName(val);
                  if (!editing) {
                    setSlug(
                      val
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/(^-|-$)/g, "")
                    );
                  }
                }}
                placeholder="e.g. Gastroenterology"
                className="mt-1.5"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="dept-slug">URL Slug</Label>
                <Input
                  id="dept-slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="gastroenterology"
                  className="mt-1.5"
                  required
                />
              </div>
              <div>
                <Label>Lucide Icon</Label>
                <Select value={icon} onValueChange={setIcon}>
                  <SelectTrigger className="mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {AVAILABLE_DEPARTMENT_ICONS.map((ic) => (
                      <SelectItem key={ic} value={ic}>
                        {ic}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="dept-desc">Description</Label>
              <Textarea
                id="dept-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe clinical scope and conditions treated..."
                className="mt-1.5"
                required
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border bg-background px-3.5 py-2.5">
              <Label htmlFor="dept-active" className="cursor-pointer">
                Active on platform
              </Label>
              <Switch
                id="dept-active"
                checked={isActive}
                onCheckedChange={setIsActive}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                {editing ? "Save Changes" : "Create Department"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Deactivate Confirmation */}
      <AlertDialog
        open={Boolean(deactivateTarget)}
        onOpenChange={(open) => !open && setDeactivateTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate {deactivateTarget?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This hides the department from new public filters while keeping
              existing specialist history intact.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-danger hover:bg-danger/90"
              onClick={() =>
                deactivateTarget &&
                deactivateMutation.mutate(deactivateTarget._id)
              }
            >
              Deactivate
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
