import { Notifications } from "@mantine/notifications";
import styles from "./NotificationsManager.module.css";

const NotificationsManager = () => {
  return <Notifications classNames={{ root: styles.root }} />;
};

export default NotificationsManager;
