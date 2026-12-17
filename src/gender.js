//gender choices shown at registration; "value" is what the backend stores
export const genderOptions = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "prefer_not_to_say", label: "Prefer not to say" },
];

//the readable name for a stored gender value, eg: "prefer_not_to_say" -> "Prefer not to say"
export const getGenderLabel = (value) => {
  const option = genderOptions.find((each) => each.value === value);
  return option ? option.label : "";
};
