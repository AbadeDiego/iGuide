import { Platform } from 'react-native';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { discover } from './discoveries';

const task = 'iguide-cabrobo-location';
const channel = 'historias-cabrobo';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false
  })
});

async function notify(story) {
  const permission = await Notifications.getPermissionsAsync();
  if (!permission.granted && permission.ios?.status !== Notifications.IosAuthorizationStatus.PROVISIONAL) return;
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'História descoberta em Cabrobó',
      body: story.name,
      sound: true,
      data: { storyId: story.id }
    },
    trigger: Platform.OS === 'android' ? { channelId: channel } : null
  });
}

TaskManager.defineTask(task, async ({ data, error }) => {
  if (error || !data?.locations?.length) return;
  for (const location of data.locations) {
    try { await discover(location.coords, notify); }
    catch (error) { console.warn('Falha ao registrar a descoberta', error); }
  }
});

export const supportsBackground = true;

export function isBackgroundActive() {
  return Location.hasStartedLocationUpdatesAsync(task);
}

export async function requestWhileUsing() {
  const result = await Location.requestForegroundPermissionsAsync();
  if (!result.granted) throw new Error('Autorize a localização nas configurações para descobrir histórias perto de você.');
  if (!await Location.hasServicesEnabledAsync()) throw new Error('Ative a localização do celular para começar.');
}

export async function enableNotifications() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(channel, {
      name: 'Histórias próximas', importance: Notifications.AndroidImportance.HIGH
    });
  }
  const result = await Notifications.requestPermissionsAsync();
  return result.granted || result.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
}

export async function enableBackground() {
  const permission = await Location.requestBackgroundPermissionsAsync();
  if (!permission.granted) throw new Error('Para receber avisos com a tela bloqueada, permita o acesso à localização em segundo plano nas configurações.');
  if (await Location.hasStartedLocationUpdatesAsync(task)) return;
  await Location.startLocationUpdatesAsync(task, {
    accuracy: Location.Accuracy.High,
    distanceInterval: 15,
    timeInterval: 5000,
    showsBackgroundLocationIndicator: true,
    pausesUpdatesAutomatically: false,
    activityType: Location.ActivityType.Other,
    foregroundService: {
      notificationTitle: 'iGuide em exploração',
      notificationBody: 'O guia está procurando histórias perto de você.',
      notificationColor: '#0C1042',
      killServiceOnDestroy: true
    }
  });
}

export async function stopBackground() {
  if (await Location.hasStartedLocationUpdatesAsync(task)) {
    await Location.stopLocationUpdatesAsync(task);
  }
}

export async function watchPosition(onPosition, onError) {
  const subscription = await Location.watchPositionAsync(
    { accuracy: Location.Accuracy.High, distanceInterval: 10, timeInterval: 4000 },
    ({ coords }) => onPosition(coords),
    onError
  );
  Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High })
    .then(({ coords }) => onPosition(coords)).catch(() => {});
  return () => subscription.remove();
}

export function processPosition(position) {
  return discover(position, notify);
}

export function onNotificationOpen(open) {
  const handle = response => {
    const id = response?.notification.request.content.data.storyId;
    if (id) {
      open(id);
      Notifications.clearLastNotificationResponseAsync().catch(() => {});
    }
  };
  const listener = Notifications.addNotificationResponseReceivedListener(handle);
  Notifications.getLastNotificationResponseAsync().then(handle).catch(() => {});
  return () => listener.remove();
}
