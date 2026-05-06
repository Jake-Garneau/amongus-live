import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Settings, X, Trash2, Check } from 'lucide-react-native';
import { supabase } from '../lib/supabase';
import { type Task } from '../lib/types';

type Props = {
  tasks: Task[];
};

export default function TasksScreen({ tasks }: Props) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newLocation, setNewLocation] = useState('');

  const completed = tasks.filter((t) => t.completed).length;

  async function toggleTask(task: Task) {
    await supabase
      .from('tasks')
      .update({ completed: !task.completed })
      .eq('id', task.id);
  }

  async function addTask() {
    const title = newTitle.trim();

    if (!title) return;

    await supabase.from('tasks').insert({
      title,
      location: newLocation.trim(),
      completed: false,
    });
    setNewTitle('');
    setNewLocation('');
  }

  async function deleteTask(id: string) {
    await supabase.from('tasks').delete().eq('id', id);
  }

  async function resetAllTasks() {
    await supabase.from('tasks').update({ completed: false }).neq('id', '');
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>TASKS</Text>
          <Text style={styles.progress}>
            {completed}/{tasks.length} completed
          </Text>
        </View>
        <TouchableOpacity
          style={styles.settingsBtn}
          onPress={() => setSettingsOpen(true)}
        >
          <Settings color="#fff" size={18} />
        </TouchableOpacity>
      </View>

      <View style={styles.progressBar}>
        <View
          style={[
            styles.progressFill,
            { width: `${tasks.length > 0 ? (completed / tasks.length) * 100 : 0}%` },
          ]}
        />
      </View>

      <FlatList
        data={tasks}
        keyExtractor={(item) => item.id}
        style={styles.list}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.taskRow, item.completed && styles.taskCompleted]}
            onPress={() => toggleTask(item)}
          >
            <View style={[styles.checkbox, item.completed && styles.checked]}>
              {item.completed ? <Check color="#1a1a2e" size={16} strokeWidth={3} /> : null}
            </View>
            <View style={styles.taskInfo}>
              <Text
                style={[styles.taskTitle, item.completed && styles.taskTitleDone]}
              >
                {item.title}
              </Text>
              {item.location ? (
                <Text style={styles.taskLocation}>{item.location}</Text>
              ) : null}
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>
            No tasks yet. Open settings to add tasks.
          </Text>
        }
      />

      <Modal visible={settingsOpen} animationType="slide">
        <KeyboardAvoidingView
          style={styles.modalFull}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>TASK SETTINGS</Text>
            <TouchableOpacity
              style={styles.closeIconBtn}
              onPress={() => setSettingsOpen(false)}
            >
              <X color="#fff" size={24} />
            </TouchableOpacity>
          </View>

          <View style={styles.addSection}>
            <TextInput
              style={styles.input}
              placeholder="Task title"
              placeholderTextColor="#666"
              value={newTitle}
              onChangeText={setNewTitle}
              returnKeyType="next"
            />
            <TextInput
              style={styles.input}
              placeholder="Location"
              placeholderTextColor="#666"
              value={newLocation}
              onChangeText={setNewLocation}
              returnKeyType="done"
              onSubmitEditing={addTask}
            />
            <TouchableOpacity style={styles.addBtn} onPress={addTask}>
              <Text style={styles.addBtnText}>ADD TASK</Text>
            </TouchableOpacity>
          </View>

          <FlatList
            data={tasks}
            keyExtractor={(item) => item.id}
            style={styles.editList}
            contentContainerStyle={styles.editListContent}
            renderItem={({ item }) => (
              <View style={styles.editRow}>
                <View style={styles.editInfo}>
                  <Text style={styles.editTitle}>{item.title}</Text>
                  {item.location ? (
                    <Text style={styles.editLocation}>{item.location}</Text>
                  ) : null}
                </View>
                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={() => deleteTask(item.id)}
                >
                  <Trash2 color="#fff" size={16} />
                </TouchableOpacity>
              </View>
            )}
            ListEmptyComponent={
              <Text style={styles.editEmpty}>No tasks added yet.</Text>
            }
          />

          <View style={styles.modalBottom}>
            <TouchableOpacity style={styles.resetBtn} onPress={resetAllTasks}>
              <Text style={styles.resetText}>RESET ALL</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
    padding: 24,
    paddingTop: 60,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: '#4ecca3',
    letterSpacing: 4,
  },
  progress: {
    fontSize: 14,
    color: '#888',
    marginTop: 4,
  },
  settingsBtn: {
    backgroundColor: '#0f3460',
    padding: 12,
    borderRadius: 10,
  },
  progressBar: {
    height: 6,
    backgroundColor: '#16213e',
    borderRadius: 3,
    marginBottom: 16,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4ecca3',
    borderRadius: 3,
  },
  list: {
    flex: 1,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#16213e',
    padding: 16,
    borderRadius: 10,
    marginBottom: 8,
  },
  taskCompleted: {
    opacity: 0.6,
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#0f3460',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  checked: {
    backgroundColor: '#4ecca3',
    borderColor: '#4ecca3',
  },
  taskInfo: {
    flex: 1,
  },
  taskTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  taskTitleDone: {
    textDecorationLine: 'line-through',
    color: '#888',
  },
  taskLocation: {
    color: '#666',
    fontSize: 13,
    marginTop: 2,
  },
  empty: {
    color: '#555',
    textAlign: 'center',
    marginTop: 48,
    fontSize: 14,
  },
  modalFull: {
    flex: 1,
    backgroundColor: '#1a1a2e',
    paddingTop: 60,
    paddingHorizontal: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#4ecca3',
    letterSpacing: 3,
  },
  closeIconBtn: {
    padding: 8,
    backgroundColor: '#16213e',
    borderRadius: 8,
  },
  addSection: {
    marginBottom: 20,
  },
  input: {
    backgroundColor: '#16213e',
    borderRadius: 10,
    padding: 14,
    color: '#fff',
    fontSize: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#0f3460',
  },
  addBtn: {
    backgroundColor: '#4ecca3',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  addBtnText: {
    color: '#1a1a2e',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 2,
  },
  editList: {
    flex: 1,
  },
  editListContent: {
    paddingBottom: 16,
  },
  editRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#16213e',
    padding: 12,
    borderRadius: 8,
    marginBottom: 6,
  },
  editInfo: {
    flex: 1,
  },
  editTitle: {
    color: '#fff',
    fontSize: 14,
  },
  editLocation: {
    color: '#666',
    fontSize: 12,
    marginTop: 2,
  },
  editEmpty: {
    color: '#555',
    textAlign: 'center',
    marginTop: 24,
    fontSize: 14,
  },
  deleteBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#e94560',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  modalBottom: {
    paddingVertical: 16,
  },
  resetBtn: {
    backgroundColor: '#16213e',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e94560',
  },
  resetText: {
    color: '#e94560',
    fontWeight: '700',
    letterSpacing: 1,
  },
});
