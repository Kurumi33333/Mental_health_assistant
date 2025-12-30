import React from "react";
import { Brain } from "lucide-react";

const Header: React.FC = () => {
  return (
    <div className="flex items-center px-3 py-5 bg-[#171717]">
      <div className="flex items-center gap-2">
        <Brain className="w-5 h-5 text-white/80" />
        <span className="text-[14px] font-semibold text-white/90">心理助手</span>
      </div>
    </div>
  );
};

export default Header;