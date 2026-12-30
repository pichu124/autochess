import { Capacitor } from '@capacitor/core';
import { reminderAt } from '../core/reminder';
import { IDLE_CONFIG, REMINDER_CONFIG, t } from '../data';
import { useGameStore } from './store/useGameStore';

const ID = 1;

/** Only the app can remind, and only one built since it learned to. */
export const canRemind = (): boolean => Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('LocalNotifications');

const plugin = async () => (await import('@capacitor/local-notifications')).LocalNotifications;

/** Asks the phone for leave to send reminders. */
export async function askToRemind(): Promise<boolean> {
  try {
    return (await (await plugin()).requestPermissions()).display === 'granted';
  } catch {
    return false;
  }
}

/** Sets the one reminder when the player leaves, and takes it back when they return. */
export async function planReminder(isActive: boolean): Promise<void> {
  if (!canRemind()) return;
  try {
    const notifications = await plugin();
    await notifications.cancel({ notifications: [{ id: ID }] });
    const { settings, lastActiveTimestamp } = useGameStore.getState().saveState;
    const at = isActive || !settings.remind ? null : reminderAt(lastActiveTimestamp, Date.now(), IDLE_CONFIG, REMINDER_CONFIG);
    if (at === null) return;
    await notifications.schedule({ notifications: [{ id: ID, title: t('app.title'), body: t('reminder.full'), schedule: { at: new Date(at) } }] });
  } catch {
    // Without a reminder the game goes on as ever.
  }
}
