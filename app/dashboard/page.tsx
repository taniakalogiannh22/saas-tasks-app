"use client";

import { useEffect, useState } from "react";
import { auth, db } from "@/lib/firebase";
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  updateDoc,
  onSnapshot,
} from "firebase/firestore";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { useRouter } from "next/navigation";

import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";

import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";

import { CSS } from "@dnd-kit/utilities";

/*  SORTABLE ITEM  */
function SortableItem({ task, children }: any) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <li ref={setNodeRef} style={style} {...attributes} {...listeners}>
      {children}
    </li>
  );
}

/*  PAGE  */
export default function DashboardPage() {
  const [user, setUser] = useState<any>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [taskText, setTaskText] = useState("");
  const [search, setSearch] = useState("");

  const [filter, setFilter] = useState<
    "all" | "completed" | "pending"
  >("all");

  const router = useRouter();

  /*  AUTH */
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (!currentUser) router.push("/login");
      else setUser(currentUser);
    });

    return () => unsubscribe();
  }, []);

  /*  REALTIME  */
  useEffect(() => {
    if (!user) return;

    const unsubscribe = onSnapshot(collection(db, "tasks"), (snapshot) => {
      const data: any[] = [];

      snapshot.forEach((docItem) => {
        const task = docItem.data();

        if (task.userId === user.uid) {
          data.push({ id: docItem.id, ...task });
        }
      });

      setTasks(data);
    });

    return () => unsubscribe();
  }, [user]);

  /*  FILTER + SEARCH  */
  const filteredTasks = tasks
    .filter((task) => {
      if (filter === "completed") return task.completed;
      if (filter === "pending") return !task.completed;
      return true;
    })
    .filter((task) =>
      task.text.toLowerCase().includes(search.toLowerCase())
    );

  /*  CRUD  */
  const addTask = async () => {
    if (!taskText || !user) return;

    await addDoc(collection(db, "tasks"), {
      text: taskText,
      userId: user.uid,
      completed: false,
      createdAt: new Date(),
      dueDate: null,
    });

    setTaskText("");
  };

  const deleteTask = async (id: string) => {
    await deleteDoc(doc(db, "tasks", id));
  };

  const toggleTask = async (id: string, current: boolean) => {
    await updateDoc(doc(db, "tasks", id), {
      completed: !current,
    });
  };

  const setDueDate = async (id: string, date: string) => {
    await updateDoc(doc(db, "tasks", id), {
      dueDate: date,
    });
  };

  /*  DRAG  */
  const sensors = useSensors(useSensor(PointerSensor));

  const handleDragEnd = (event: any) => {
    const { active, over } = event;

    if (!over || active.id === over.id) return;

    const oldIndex = filteredTasks.findIndex((t) => t.id === active.id);
    const newIndex = filteredTasks.findIndex((t) => t.id === over.id);

    setTasks((items) => arrayMove(items, oldIndex, newIndex));
  };

  const handleLogout = async () => {
    await signOut(auth);
    router.push("/login");
  };

  if (!user) return <p className="p-6">Loading...</p>;

  return (
    <div className="flex min-h-screen bg-gray-100">

      {/* Sidebar */}
      <aside className="w-64 bg-white shadow p-6 flex flex-col justify-between">
        <div>
          <h2 className="text-xl font-bold mb-6">Dashboard</h2>
        </div>

        <button
          onClick={handleLogout}
          className="bg-red-500 text-white px-4 py-2 rounded-lg"
        >
          Logout
        </button>
      </aside>

      {/* Main */}
      <main className="flex-1 p-8">

        <h1 className="text-2xl font-bold mb-4">
          Welcome!
        </h1>

        {/* Search */}
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search tasks..."
          className="border p-3 rounded-lg w-full mb-4"
        />

        {/* Filters */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setFilter("all")}
            className={`px-4 py-2 border rounded ${
              filter === "all" ? "bg-black text-white" : ""
            }`}
          >
            All
          </button>

          <button
            onClick={() => setFilter("pending")}
            className={`px-4 py-2 border rounded ${
              filter === "pending" ? "bg-black text-white" : ""
            }`}
          >
            Pending
          </button>

          <button
            onClick={() => setFilter("completed")}
            className={`px-4 py-2 border rounded ${
              filter === "completed" ? "bg-black text-white" : ""
            }`}
          >
            Completed
          </button>
        </div>

        {/* Add task */}
        <div className="flex gap-2 mb-6">
          <input
            value={taskText}
            onChange={(e) => setTaskText(e.target.value)}
            placeholder="Enter task..."
            className="border p-3 rounded-lg w-full"
          />

          <button
            onClick={addTask}
            className="bg-black text-white px-6 rounded-lg"
          >
            Add
          </button>
        </div>

        {/* Drag & Drop */}
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={filteredTasks.map((t) => t.id)}
            strategy={verticalListSortingStrategy}
          >
            <ul className="space-y-2">
              {filteredTasks.map((task) => (
                <SortableItem key={task.id} task={task}>
                  <li className="flex justify-between border p-3 items-center bg-white rounded-lg">

                    <div>
                      <p
                        className={
                          task.completed
                            ? "line-through text-gray-400"
                            : ""
                        }
                      >
                        {task.text}
                      </p>

                      {/* Due date */}
                      <input
                        type="date"
                        value={task.dueDate || ""}
                        onChange={(e) =>
                          setDueDate(task.id, e.target.value)
                        }
                        className="text-sm mt-1 border p-1 rounded"
                      />
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() =>
                          toggleTask(task.id, task.completed)
                        }
                        className="text-green-500"
                      >
                        {task.completed ? "Undo" : "Done"}
                      </button>

                      <button
                        onClick={() => deleteTask(task.id)}
                        className="text-red-500"
                      >
                        Delete
                      </button>
                    </div>

                  </li>
                </SortableItem>
              ))}
            </ul>
          </SortableContext>
        </DndContext>

      </main>
    </div>
  );
}