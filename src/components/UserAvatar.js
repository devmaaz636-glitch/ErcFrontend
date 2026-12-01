import PersonImage from './PersonImage';

/** The signed-in user's photo, or a neutral person icon when they have none. */
export default function UserAvatar({ uri, size = 40, style }) {
  return <PersonImage uri={uri} style={[{ width: size, height: size, borderRadius: size / 2 }, style]} />;
}
