// Default categories every new pharmacy store starts with, seeded when the business is registered and
// when a branch is created.

export interface IDefaultCategory {
  name: string
  description: string
}

export const DEFAULT_CATEGORIES: IDefaultCategory[] = [
  { name: "Analgésicos", description: "Calmantes del dolor y antifebriles" },
  { name: "Antiinflamatorios", description: "Medicamentos para reducir la inflamación" },
  { name: "Antibióticos", description: "Medicamentos antimicrobianos con y sin receta" },
  { name: "Antialérgicos", description: "Antihistamínicos y tratamiento de alergias" },
  { name: "Antigripales", description: "Resfriado, tos y congestión" },
  { name: "Vitaminas y suplementos", description: "Vitaminas, minerales y complementos nutricionales" },
  { name: "Dermatológicos", description: "Cremas, pomadas y cuidado de la piel" },
  { name: "Oftalmológicos", description: "Gotas y lubricantes para los ojos" },
  { name: "Digestivos", description: "Antiácidos, protectores gástricos y laxantes" },
  { name: "Cardiovasculares", description: "Hipertensión, colesterol y circulación" },
  { name: "Diabetes", description: "Medicamentos e insumos para el control de la glucemia" },
  { name: "Material de curación", description: "Gasas, vendas, jeringas y antisépticos" },
  { name: "Higiene personal", description: "Cuidado corporal, bucal y desinfección" },
  { name: "Cuidado del bebé", description: "Fórmulas, pañales y productos para bebés" },
  { name: "Varios", description: "Productos que no encajan en ninguna otra categoría" },
]
