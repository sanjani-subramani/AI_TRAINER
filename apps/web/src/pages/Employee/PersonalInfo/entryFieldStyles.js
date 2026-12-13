export const entrySelectMenuProps = {
  PaperProps: {
    sx: {
      maxHeight: 260,
      overflowY: "auto",
      "&::-webkit-scrollbar": {
        width: 6,
      },
      "&::-webkit-scrollbar-thumb": {
        backgroundColor: "rgba(0, 0, 0, 0.2)",
        borderRadius: 3,
      },
    },
  },
};

export const entryFieldSx = {
  width: "100%",
  textAlign: "left",
  "& .MuiOutlinedInput-root": {
    fontWeight: 600,
    boxShadow: "0px 2px 6px 0px rgba(0, 0, 0, 0.2)",
    borderRadius: "4px",
    bgcolor: "common.white",
    "&.Mui-error": {
      boxShadow: "0px 2px 6px 0px rgba(211, 47, 47, 0.3)",
    },
  },
  "& .MuiSelect-select": {
    textAlign: "left",
  },
};

export const fieldCellSx = {
  minWidth: 0,
  width: "100%",
};

export const entryGridSx = {
  display: "grid",
  width: "100%",
  gridTemplateColumns: {
    xs: "1fr",
    sm: "repeat(2, minmax(0, 1fr))",
    md: "repeat(4, minmax(0, 1fr))",
  },
  columnGap: 2,
  rowGap: "22px",
};

export const iconUploadButtonSx = {
  minHeight: 53,
  minWidth: 0,
  px: 1,
  fontWeight: 400,
  boxShadow: "0px 2px 6px 0px rgba(0, 0, 0, 0.2)",
  borderRadius: "4px",
  color: "text.primary",
  textTransform: "none",
};

export const fileUploadButtonSx = {
  minHeight: 53,
  width: "100%",
  justifyContent: "space-between",
  fontWeight: 400,
  boxShadow: "0px 2px 6px 0px rgba(0, 0, 0, 0.2)",
  borderRadius: "4px",
  color: "text.primary",
  textTransform: "none",
};
