import { RoomTransition } from './transitions/RoomTransition.jsx';
import { WelcomeDoor } from './transitions/WelcomeDoor.jsx';

/**
 * Root of every route: pages move room to room through the doorframe, and the
 * first visit of a session is welcomed by the opening door.
 */
export default function RootLayout() {
  return (
    <>
      <RoomTransition />
      <WelcomeDoor />
    </>
  );
}
