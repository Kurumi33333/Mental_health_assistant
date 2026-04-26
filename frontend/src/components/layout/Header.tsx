import React from "react";

const Header: React.FC = () => {
  return (
    <div className="flex items-center px-3 py-5">
      <div className="flex items-center gap-2">
        <span className="text-token-body-sm font-semibold text-foreground">心理助手</span>
      </div>
    </div>
  );
};

export default Header;
