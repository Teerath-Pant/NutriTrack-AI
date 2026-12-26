import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';

export const CATEGORIES = [
  ['breakfast', 'Breakfast logging', '09:00'],
  ['lunch', 'Lunch logging', '14:00'],
  ['snack', 'Afternoon meal', '16:00'],
  ['dinner', 'Dinner logging', '21:30'],
  ['weight', 'Daily weight', '07:30'],
  ['water', 'Drink water', '11:00'],
  ['weekly', 'Weekly review (Sunday)', '19:00'],
] as const;

export type Reminder = { on: boolean; time: string };
export type Reminders = Record<string, Reminder>;

export const isTime = (text: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(text);

export async function loadReminders(): Promise<Reminders> {
  const saved = JSON.parse((await SecureStore.getItemAsync('reminders')) ?? '{}') as Reminders;
  return Object.fromEntries(CATEGORIES.map(([key, , time]) => [key, saved[key] ?? { on: false, time }]));
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

/** Saves and reschedules. Returns false if Android notifications are not allowed. */
export async function applyReminders(reminders: Reminders): Promise<boolean> {
  const wanted = CATEGORIES.filter(([key]) => reminders[key].on);
  if (wanted.length > 0) {
    // Android 13 only asks for permission once a channel exists.
    // The enum is re-exported from the package root; the lint rule cannot follow it.
    // eslint-disable-next-line import/namespace
    await Notifications.setNotificationChannelAsync('reminders', { name: 'Reminders', importance: Notifications.AndroidImportance.DEFAULT });
    if (!(await Notifications.requestPermissionsAsync()).granted) return false;
  }
  await SecureStore.setItemAsync('reminders', JSON.stringify(reminders));
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const [key, label] of wanted) {
    const [hour, minute] = reminders[key].time.split(':').map(Number);
    await Notifications.scheduleNotificationAsync({
      content: { title: 'NutriTrack AI', body: label },
      trigger:
        key === 'weekly'
          ? { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: 1, hour, minute, channelId: 'reminders' }
          : { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: 'reminders' },
    });
  }
  return true;
}
