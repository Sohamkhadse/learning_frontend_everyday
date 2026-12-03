import { createContext, useState, useContext, useCallback } from "react";

const UserContext = createContext();

const getInitialUserState = () => {
  const token = localStorage.getItem("token");
  const savedUser = localStorage.getItem("user");

  let parsedUser = null;
  if (savedUser) {
    try {
      parsedUser = JSON.parse(savedUser);
    } catch {
      parsedUser = null;
    }
  }

  return {
    isLogin: Boolean(token),
    token: token || null,
    userId: parsedUser?.userId || null,
    email: parsedUser?.email || "",
    role: parsedUser?.role || "",
  };
};

let UserProvider = ({ children }) => {
  const [user, setUser] = useState(getInitialUserState);

  const HandleUserLogin = useCallback((token, userData) => {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(userData || {}));

    setUser({
      isLogin: true,
      token,
      userId: userData?.userId || null,
      email: userData?.email || "",
      role: userData?.role || "",
    });
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setUser({
      isLogin: false,
      token: null,
      userId: null,
      email: "",
      role: "",
    });
  }, []);

  return (
    <UserContext.Provider value={{ user, HandleUserLogin, logout }}>
      {children}
    </UserContext.Provider>
  );
};

const useUser = () => useContext(UserContext);

export { UserProvider, useUser };
