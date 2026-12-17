import type {
  FileManagerProps,
  ActionContext,
  CustomAction,
} from "@folio/react";

export function exampleActions(
  inspect: (ids: readonly string[]) => void,
): Pick<FileManagerProps, "toolbar" | "itemMenu"> {
  const actions = ({ language, ids }: ActionContext): CustomAction[] => [
    {
      id: "inspect",
      label: language === "ko" ? "선택 항목 확인" : "Inspect selection",
      disabled: !ids.length,
      onSelect: (context) => inspect(context.ids),
    },
  ];
  return {
    toolbar: { hidden: ["upload"], actions },
    itemMenu: { hidden: ["download"], actions },
  };
}
