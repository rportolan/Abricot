"use client";

import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";

interface DeleteConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  loading?: boolean;
  title: string;
  description: string;
}

export default function DeleteConfirmModal({
  open,
  onClose,
  onConfirm,
  loading,
  title,
  description,
}: DeleteConfirmModalProps) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-gray-600 text-sm mb-6">{description}</p>
      <div className="flex gap-3 justify-end">
        <Button variant="secondary" onClick={onClose} type="button">
          Annuler
        </Button>
        <Button
          variant="danger"
          onClick={onConfirm}
          loading={loading}
          type="button"
        >
          Supprimer
        </Button>
      </div>
    </Modal>
  );
}
