import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Loader2, Trash2, Edit2, Plus } from "lucide-react";
import { trpc } from "@/lib/trpc";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function StudentsPage() {
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    age: "",
    grade: "",
  });

  // tRPC queries y mutations
  const { data: students, isLoading, refetch } = trpc.students.list.useQuery();
  const createMutation = trpc.students.create.useMutation();
  const updateMutation = trpc.students.update.useMutation();
  const deleteMutation = trpc.students.delete.useMutation();

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createMutation.mutateAsync({
        name: formData.name,
        age: parseInt(formData.age),
        grade: parseFloat(formData.grade),
      });
      setFormData({ name: "", age: "", grade: "" });
      setIsCreating(false);
      refetch();
    } catch (error: any) {
      console.error("Error al crear estudiante:", error.message);
    }
  };

  const handleUpdate = async (id: number) => {
    try {
      await updateMutation.mutateAsync({
        id,
        data: {
          name: formData.name || undefined,
          age: formData.age ? parseInt(formData.age) : undefined,
          grade: formData.grade ? parseFloat(formData.grade) : undefined,
        },
      });
      setEditingId(null);
      setFormData({ name: "", age: "", grade: "" });
      refetch();
    } catch (error: any) {
      console.error("Error al actualizar estudiante:", error.message);
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm("¿Estás seguro de que deseas eliminar este estudiante?")) {
      try {
        await deleteMutation.mutateAsync({ id });
        refetch();
      } catch (error: any) {
        console.error("Error al eliminar estudiante:", error.message);
      }
    }
  };

  const handleEdit = (student: any) => {
    setEditingId(student.id);
    setFormData({
      name: student.name,
      age: student.age.toString(),
      grade: student.grade.toString(),
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">📚 Gestión de Estudiantes</h1>
          <p className="text-gray-600">Administra el registro de estudiantes del sistema</p>
        </div>

        {/* Formulario */}
        <Card className="mb-8 p-6">
          <h2 className="text-xl font-semibold mb-4">
            {editingId ? "Editar Estudiante" : "Crear Nuevo Estudiante"}
          </h2>
          <form onSubmit={editingId ? (e) => { e.preventDefault(); handleUpdate(editingId); } : handleCreate} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nombre
                </label>
                <Input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Juan Pérez"
                  required={!editingId}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Edad
                </label>
                <Input
                  type="number"
                  value={formData.age}
                  onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                  placeholder="18"
                  required={!editingId}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Calificación
                </label>
                <Input
                  type="number"
                  step="0.1"
                  value={formData.grade}
                  onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                  placeholder="85.5"
                  required={!editingId}
                />
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {createMutation.isPending || updateMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Guardando...
                  </>
                ) : editingId ? (
                  "Actualizar"
                ) : (
                  <>
                    <Plus className="mr-2 h-4 w-4" />
                    Crear
                  </>
                )}
              </Button>
              {editingId && (
                <Button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setFormData({ name: "", age: "", grade: "" });
                  }}
                  variant="outline"
                >
                  Cancelar
                </Button>
              )}
            </div>
          </form>
        </Card>

        {/* Tabla de Estudiantes */}
        <Card className="overflow-hidden">
          <div className="p-6">
            <h2 className="text-xl font-semibold mb-4">Lista de Estudiantes</h2>

            {isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              </div>
            ) : students && students.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Nombre</TableHead>
                      <TableHead>Edad</TableHead>
                      <TableHead>Calificación</TableHead>
                      <TableHead>Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {students.map((student: any) => (
                      <TableRow key={student.id}>
                        <TableCell className="font-medium">{student.id}</TableCell>
                        <TableCell>{student.name}</TableCell>
                        <TableCell>{student.age}</TableCell>
                        <TableCell>
                          <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                            student.grade >= 80 ? "bg-green-100 text-green-800" :
                            student.grade >= 60 ? "bg-yellow-100 text-yellow-800" :
                            "bg-red-100 text-red-800"
                          }`}>
                            {student.grade.toFixed(1)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleEdit(student)}
                              className="text-blue-600"
                            >
                              <Edit2 className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleDelete(student.id)}
                              className="text-red-600"
                              disabled={deleteMutation.isPending}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <p>No hay estudiantes registrados aún.</p>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
