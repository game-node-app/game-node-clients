import { CreateReportRequestDto } from "@repo/wrapper/server";

export function reportCategoryToString(category: string) {
  switch (category) {
    case CreateReportRequestDto.category.SPAM:
      return "Spam";
    case CreateReportRequestDto.category.PERSONAL:
      return "Personal";
    case CreateReportRequestDto.category.NUDITY:
      return "Nudity";
    case CreateReportRequestDto.category.SPOILER:
      return "Spoiler";
    case CreateReportRequestDto.category.SENSITIVE:
      return "Sensitive";
    case CreateReportRequestDto.category.OTHER:
      return "Other";
    default:
      return "Not available";
  }
}

export function reportCategoryToDescription(category: string) {
  switch (category) {
    case CreateReportRequestDto.category.SPAM:
      return "Any kind of spam";
    case CreateReportRequestDto.category.PERSONAL:
      return "Personal attacks, including racism, sexism, etc.";
    case CreateReportRequestDto.category.NUDITY:
      return "Sexual content";
    case CreateReportRequestDto.category.SPOILER:
      return "Reveals plot or gameplay the reader may not have reached";
    case CreateReportRequestDto.category.SENSITIVE:
      return "Violent or shocking content";
    case CreateReportRequestDto.category.OTHER:
      return "Anything that does not fit the other categories";
    default:
      return "";
  }
}

export function reportSourceTypeToString(source: string) {
  switch (source) {
    case CreateReportRequestDto.sourceType.PROFILE:
      return "Profile";
    case CreateReportRequestDto.sourceType.REVIEW:
      return "Review";
    case CreateReportRequestDto.sourceType.POST:
      return "Post";
    case CreateReportRequestDto.sourceType.REVIEW_COMMENT:
      return "Review comment";
    case CreateReportRequestDto.sourceType.ACTIVITY_COMMENT:
      return "Activity comment";
    case CreateReportRequestDto.sourceType.POST_COMMENT:
      return "Post comment";
    case CreateReportRequestDto.sourceType.CAPTURE:
      return "Capture";
    case CreateReportRequestDto.sourceType.CAPTURE_COMMENT:
      return "Capture comment";
    default:
      return "Not available";
  }
}
