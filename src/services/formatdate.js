  export const formatDate = (dateString, format = "relative") => {
    const date = new Date(dateString);
    const now = new Date();

    if (format === "relative") {
      const diffInSeconds = Math.floor((now - date) / 1000);

      if (diffInSeconds < 60) return "just now";
      if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
      if (diffInSeconds < 86400)
        return `${Math.floor(diffInSeconds / 3600)}h ago`;
      if (diffInSeconds < 2592000)
        return `${Math.floor(diffInSeconds / 86400)}d ago`;

      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: diffInSeconds > 31536000 ? "numeric" : undefined,
      });
    }

    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      ...(format === "full" && {
        hour: "2-digit",
        minute: "2-digit",
      }),
    });
  };