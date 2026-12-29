export function useSocket() {
  return {
    connected: false,
    connect: () => {},
    disconnect: () => {},
  };
}