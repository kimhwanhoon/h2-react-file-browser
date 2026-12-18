import type {
  FileBrowserProps,
  ActionContext,
  CustomAction,
} from "h2-react-file-browser";

export function exampleActions(
  inspect: (ids: readonly string[]) => void,
): Pick<FileBrowserProps, "toolbar" | "itemMenu"> {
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
